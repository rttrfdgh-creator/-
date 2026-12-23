import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  PASS_THRESHOLD,
  QUESTIONS,
  computeSkillStats,
} from '../data';
import { ADMIN_EMAIL, auth, googleProvider } from '../firebase/config';
import { testConnection } from '../firebase/errorHandler';
import {
  deleteStudentFromCloud,
  fetchLeaderboard,
  fetchOwnedStudents,
  makeStudentDocId,
  saveStudentToCloud,
  type LeaderboardRecord,
} from '../firebase/studentSync';
import type {
  LocalDB,
  MockExamAttempt,
  StudentRecord,
  SubjectId,
  TabId,
} from '../types';

const STORAGE_KEY = 'jm2';
const DARK_KEY = 'jm2_dark';

function readDB(): LocalDB {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (parsed && typeof parsed === 'object') {
      return {
        stu: parsed.stu && typeof parsed.stu === 'object' ? parsed.stu : {},
        cur: typeof parsed.cur === 'string' ? parsed.cur : null,
      };
    }
  } catch {
    // ignore storage parse error
  }
  return { stu: {}, cur: null };
}

function writeDB(db: LocalDB): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota error
  }
}

export const DEFAULT_SCHOOL = 'الثانوية الثامنة بالطائف';

function normalizeStudent(key: string, raw: Partial<StudentRecord>): StudentRecord {
  return {
    key,
    name: raw.name ?? 'طالبة',
    grade: raw.grade ?? 'أول ثانوي',
    cls: raw.cls ?? '١',
    school: (raw.school ?? '').trim() || DEFAULT_SCHOOL,
    ans: raw.ans && typeof raw.ans === 'object' ? raw.ans : {},
    pr: raw.pr && typeof raw.pr === 'object' ? raw.pr : {},
    po: raw.po && typeof raw.po === 'object' ? raw.po : {},
    kn: raw.kn && typeof raw.kn === 'object' ? raw.kn : {},
    er: raw.er && typeof raw.er === 'object' ? raw.er : {},
    mk: Array.isArray(raw.mk) ? raw.mk : [],
    notes: raw.notes && typeof raw.notes === 'object' ? raw.notes : {},
    visits: typeof raw.visits === 'number' && raw.visits > 0 ? raw.visits : 1,
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    docId: raw.docId,
    ownerId: raw.ownerId,
    cloudStats: raw.cloudStats,
  };
}

function leaderboardToStudent(entry: LeaderboardRecord): StudentRecord {
  const key = `${entry.name}|${entry.grade}|${entry.cls}|${entry.school}`;
  return {
    key,
    name: entry.name,
    grade: entry.grade,
    cls: entry.cls,
    school: entry.school,
    ans: {},
    pr: {},
    po: {},
    kn: {},
    er: {},
    mk: [],
    notes: {},
    visits: entry.visits,
    updatedAt: entry.updatedAt,
    docId: entry.docId,
    ownerId: entry.ownerId,
    cloudStats: {
      done: entry.answeredCount,
      total: QUESTIONS.length,
      correct: entry.correctCount,
      mastery: entry.masteryPct / 100,
      completion: entry.completionPct / 100,
    },
  };
}

export function useAppStore() {
  const [db, setDb] = useState<LocalDB>(() => readDB());
  const [tab, setTab] = useState<TabId>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#t') return 't';
    return 'home';
  });
  const [subject, setSubject] = useState<SubjectId>('chem');
  const [teacherAuth, setTeacherAuth] = useState<boolean>(false);
  const [confettiKey, setConfettiKey] = useState<number>(0);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(DARK_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  // Firebase Auth & Cloud Sync state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [cloudLoading, setCloudLoading] = useState<boolean>(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRecord[]>([]);

  const dbRef = useRef<LocalDB>(db);
  dbRef.current = db;

  const authUserRef = useRef<User | null>(authUser);
  authUserRef.current = authUser;

  const pendingSyncRef = useRef<Map<string, StudentRecord>>(new Map());
  const syncTimerRef = useRef<number | null>(null);

  const isAdminUser = Boolean(
    authUser && authUser.emailVerified && authUser.email === ADMIN_EMAIL,
  );

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(DARK_KEY, darkMode ? '1' : '0');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Startup connection check
  useEffect(() => {
    void testConnection();
  }, []);

  const commitDB = useCallback((updater: (prev: LocalDB) => LocalDB) => {
    setDb((prev) => {
      const next = updater(prev);
      writeDB(next);
      dbRef.current = next;
      return next;
    });
  }, []);

  const syncSingleRecordNow = useCallback(
    async (record: StudentRecord) => {
      const user = authUserRef.current;
      if (!user || !user.emailVerified) return;
      try {
        const docId = await saveStudentToCloud(
          user.uid,
          record,
          record.docId,
          DEFAULT_SCHOOL,
        );
        commitDB((prev) => {
          const existing = prev.stu[record.key];
          if (!existing) return prev;
          return {
            ...prev,
            stu: {
              ...prev.stu,
              [record.key]: {
                ...existing,
                docId,
                ownerId: existing.ownerId ?? user.uid,
              },
            },
          };
        });
        setCloudError(null);
      } catch (err) {
        setCloudError('تعذر حفظ البيانات سحابيًا مؤقتًا، تم حفظها محليًا.');
        console.error('Cloud sync error:', err);
      }
    },
    [commitDB],
  );

  const scheduleCloudSync = useCallback(
    (record: StudentRecord) => {
      const user = authUserRef.current;
      if (!user || !user.emailVerified) return;
      pendingSyncRef.current.set(record.key, record);
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
      syncTimerRef.current = window.setTimeout(() => {
        const batchItems = Array.from(pendingSyncRef.current.values());
        pendingSyncRef.current.clear();
        syncTimerRef.current = null;
        for (const item of batchItems) {
          void syncSingleRecordNow(item);
        }
      }, 1200);
    },
    [syncSingleRecordNow],
  );

  const refreshCloudData = useCallback(
    async (userOverride?: User | null) => {
      const user = userOverride !== undefined ? userOverride : authUserRef.current;
      if (!user || !user.emailVerified) return;
      setCloudLoading(true);
      try {
        const [owned, lb] = await Promise.all([
          fetchOwnedStudents(user.uid, user.email, user.emailVerified),
          fetchLeaderboard(),
        ]);

        setLeaderboard(lb);

        // Merge owned cloud students into local DB
        const localSnapshot = dbRef.current;
        const mergedStu: Record<string, StudentRecord> = { ...localSnapshot.stu };
        const ownedKeys = new Set<string>();

        for (const cs of owned) {
          ownedKeys.add(cs.key);
          const local = mergedStu[cs.key];
          if (!local) {
            mergedStu[cs.key] = normalizeStudent(cs.key, cs);
          } else {
            const localAnsCount = Object.keys(local.ans ?? {}).length;
            const cloudAnsCount = Object.keys(cs.ans ?? {}).length;
            const localVisits = local.visits ?? 1;
            const cloudVisits = cs.visits ?? 1;
            // Prefer the richer/newer record, preserving docId & ownerId
            if (cloudAnsCount >= localAnsCount && cloudVisits >= localVisits) {
              mergedStu[cs.key] = normalizeStudent(cs.key, cs);
            } else {
              mergedStu[cs.key] = normalizeStudent(cs.key, {
                ...local,
                docId: cs.docId,
                ownerId: cs.ownerId,
                visits: Math.max(localVisits, cloudVisits),
              });
            }
          }
        }

        // Upload any local-only records belonging to this browser once user signs in
        const toUpload: StudentRecord[] = [];
        for (const [k, s] of Object.entries(mergedStu)) {
          const norm = normalizeStudent(k, s);
          if (!ownedKeys.has(k) && (!norm.ownerId || norm.ownerId === user.uid)) {
            const docId = norm.docId ?? makeStudentDocId(user.uid, k);
            toUpload.push({ ...norm, docId, ownerId: user.uid });
          }
        }

        commitDB((prev) => ({
          stu: mergedStu,
          cur: prev.cur && mergedStu[prev.cur] ? prev.cur : prev.cur,
        }));

        if (toUpload.length > 0) {
          for (const rec of toUpload) {
            await saveStudentToCloud(user.uid, rec, rec.docId, DEFAULT_SCHOOL);
          }
          const refreshedLb = await fetchLeaderboard();
          setLeaderboard(refreshedLb);
        }

        setCloudError(null);
      } catch (err) {
        console.error('Failed to refresh cloud data:', err);
        setCloudError('تعذر تحديث البيانات من السحابة مؤقتًا.');
      } finally {
        setCloudLoading(false);
      }
    },
    [commitDB],
  );

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      authUserRef.current = user;
      setAuthReady(true);
      if (user && user.emailVerified) {
        void refreshCloudData(user);
      } else {
        setLeaderboard([]);
      }
    });
    return () => {
      unsub();
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [refreshCloudData]);

  // Refresh leaderboard when visiting Honor Board or Teacher Portal while signed in
  useEffect(() => {
    if ((tab === 'honor' || tab === 't' || tab === 'cert') && authUser?.emailVerified) {
      void fetchLeaderboard()
        .then(setLeaderboard)
        .catch(() => {});
    }
  }, [tab, authUser]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setCloudError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return false;
      }
      setCloudError('تعذر تسجيل الدخول بحساب Google. تأكدي من السماح بالنوافذ المنبثقة.');
      return false;
    }
  }, []);

  const signOutGoogle = useCallback(async () => {
    try {
      await signOut(auth);
      setTeacherAuth(false);
    } catch (err) {
      console.error('Sign out error:', err);
    }
  }, []);

  const currentStudent: StudentRecord | null =
    db.cur && db.stu[db.cur] ? normalizeStudent(db.cur, db.stu[db.cur]) : null;

  // Combine owned/local full student records with public cloud leaderboard entries (no duplicates)
  const allStudents: StudentRecord[] = useMemo(() => {
    const byDocId = new Map<string, StudentRecord>();
    const byKey = new Map<string, StudentRecord>();

    for (const [k, s] of Object.entries(db.stu)) {
      const norm = normalizeStudent(k, s);
      byKey.set(k, norm);
      if (norm.docId) byDocId.set(norm.docId, norm);
    }

    for (const entry of leaderboard) {
      if (byDocId.has(entry.docId)) continue;
      const converted = leaderboardToStudent(entry);
      if (byKey.has(converted.key)) continue;
      byKey.set(converted.key, converted);
    }

    return Array.from(byKey.values());
  }, [db.stu, leaderboard]);

  const triggerConfetti = useCallback(() => {
    setConfettiKey((k) => k + 1);
  }, []);

  const registerStudent = useCallback(
    (name: string, grade: string, cls: string, school: string = DEFAULT_SCHOOL) => {
      const cleanName = name.trim().replace(/\s+/g, ' ');
      const cleanCls = cls.trim() || '١';
      const cleanSchool = school.trim().replace(/\s+/g, ' ') || DEFAULT_SCHOOL;
      if (!cleanName) return false;
      const key = `${cleanName}|${grade}|${cleanCls}|${cleanSchool}`;
      let savedRecord: StudentRecord | null = null;

      commitDB((prev) => {
        const existing = prev.stu[key];
        const prevNorm = existing ? normalizeStudent(key, existing) : null;
        const record: StudentRecord = prevNorm
          ? {
              ...prevNorm,
              school: cleanSchool,
              visits: (prevNorm.visits ?? 0) + 1,
              updatedAt: new Date().toISOString(),
            }
          : normalizeStudent(key, {
              name: cleanName,
              grade,
              cls: cleanCls,
              school: cleanSchool,
              visits: 1,
            });
        savedRecord = record;
        return {
          stu: { ...prev.stu, [key]: record },
          cur: key,
        };
      });

      if (savedRecord && authUserRef.current?.emailVerified) {
        void syncSingleRecordNow(savedRecord).then(() => {
          void fetchLeaderboard().then(setLeaderboard).catch(() => {});
        });
      }
      return true;
    },
    [commitDB, syncSingleRecordNow],
  );

  const switchStudent = useCallback(
    (key: string) => {
      let updatedRecord: StudentRecord | null = null;
      commitDB((prev) => {
        if (!prev.stu[key]) return prev;
        const norm = normalizeStudent(key, prev.stu[key]);
        const nextRec: StudentRecord = {
          ...norm,
          visits: (norm.visits ?? 0) + 1,
          updatedAt: new Date().toISOString(),
        };
        updatedRecord = nextRec;
        return {
          stu: {
            ...prev.stu,
            [key]: nextRec,
          },
          cur: key,
        };
      });

      if (updatedRecord && authUserRef.current?.emailVerified) {
        void syncSingleRecordNow(updatedRecord).then(() => {
          void fetchLeaderboard().then(setLeaderboard).catch(() => {});
        });
      }
    },
    [commitDB, syncSingleRecordNow],
  );

  const logoutStudent = useCallback(() => {
    commitDB((prev) => ({ ...prev, cur: null }));
    setTab('reg');
  }, [commitDB]);

  const deleteStudent = useCallback(
    (key: string) => {
      const target = dbRef.current.stu[key] ?? allStudents.find((s) => s.key === key);
      commitDB((prev) => {
        const nextStu = { ...prev.stu };
        delete nextStu[key];
        return {
          stu: nextStu,
          cur: prev.cur === key ? null : prev.cur,
        };
      });
      if (target?.docId) {
        setLeaderboard((prev) => prev.filter((item) => item.docId !== target.docId));
        if (authUserRef.current?.emailVerified) {
          void deleteStudentFromCloud(target.docId).catch((err) => {
            console.error('Delete cloud student error:', err);
            setCloudError('تعذر حذف السجل من السحابة — تأكدي من تسجيل الدخول بحساب المشرفة.');
          });
        }
      }
    },
    [commitDB, allStudents],
  );

  const answerQuestion = useCallback(
    (questionId: number, optionIndex: number) => {
      if (!dbRef.current.cur) return;
      const q = QUESTIONS.find((item) => item.id === questionId);
      if (!q) return;
      const activeKey = dbRef.current.cur;
      let shouldCelebrate = false;
      let nextRecord: StudentRecord | null = null;

      commitDB((prev) => {
        const raw = prev.stu[activeKey];
        if (!raw) return prev;
        const st = normalizeStudent(activeKey, raw);
        if (st.ans[String(questionId)] !== undefined) return prev;

        const nextAns = { ...st.ans, [String(questionId)]: optionIndex };
        const nextEr = { ...st.er };
        if (optionIndex !== q.a) {
          nextEr[String(questionId)] = (nextEr[String(questionId)] ?? 0) + 1;
        }

        const nextPr = { ...st.pr };
        const nextPo = { ...st.po };
        const stats = computeSkillStats(q.sk, nextAns);
        if (stats.total > 0 && stats.done === stats.total) {
          const pct = Math.round(stats.ratio * 100);
          if (nextPr[String(q.sk)] === undefined) nextPr[String(q.sk)] = pct;
          else nextPo[String(q.sk)] = pct;
          if (stats.ratio >= PASS_THRESHOLD) shouldCelebrate = true;
        }

        nextRecord = {
          ...st,
          ans: nextAns,
          er: nextEr,
          pr: nextPr,
          po: nextPo,
          updatedAt: new Date().toISOString(),
        };

        return {
          ...prev,
          stu: {
            ...prev.stu,
            [activeKey]: nextRecord,
          },
        };
      });

      if (nextRecord) {
        scheduleCloudSync(nextRecord);
      }
      if (shouldCelebrate) {
        triggerConfetti();
      }
    },
    [commitDB, scheduleCloudSync, triggerConfetti],
  );

  const retakeSkill = useCallback(
    (skillIndex: number) => {
      if (!dbRef.current.cur) return;
      const activeKey = dbRef.current.cur;
      const skillIds = QUESTIONS.filter((q) => q.sk === skillIndex).map((q) => String(q.id));
      let nextRecord: StudentRecord | null = null;

      commitDB((prev) => {
        const raw = prev.stu[activeKey];
        if (!raw) return prev;
        const st = normalizeStudent(activeKey, raw);
        const beforeStats = computeSkillStats(skillIndex, st.ans);
        const nextPr = { ...st.pr };
        if (beforeStats.done > 0 && nextPr[String(skillIndex)] === undefined) {
          nextPr[String(skillIndex)] = Math.round(beforeStats.ratio * 100);
        }
        const nextAns = { ...st.ans };
        for (const id of skillIds) {
          delete nextAns[id];
        }
        nextRecord = {
          ...st,
          ans: nextAns,
          pr: nextPr,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          stu: {
            ...prev.stu,
            [activeKey]: nextRecord,
          },
        };
      });

      if (nextRecord && authUserRef.current?.emailVerified) {
        void syncSingleRecordNow(nextRecord);
      }
    },
    [commitDB, syncSingleRecordNow],
  );

  const setFlashcardStatus = useCallback(
    (cardId: string, status: 'known' | 'review') => {
      if (!dbRef.current.cur) return;
      const activeKey = dbRef.current.cur;
      let nextRecord: StudentRecord | null = null;

      commitDB((prev) => {
        const raw = prev.stu[activeKey];
        if (!raw) return prev;
        const st = normalizeStudent(activeKey, raw);
        nextRecord = {
          ...st,
          kn: { ...st.kn, [cardId]: status },
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          stu: {
            ...prev.stu,
            [activeKey]: nextRecord,
          },
        };
      });

      if (nextRecord) {
        scheduleCloudSync(nextRecord);
      }
    },
    [commitDB, scheduleCloudSync],
  );

  const recordMockAttempt = useCallback(
    (attempt: MockExamAttempt) => {
      if (!dbRef.current.cur) return;
      const activeKey = dbRef.current.cur;
      let nextRecord: StudentRecord | null = null;

      commitDB((prev) => {
        const raw = prev.stu[activeKey];
        if (!raw) return prev;
        const st = normalizeStudent(activeKey, raw);
        nextRecord = {
          ...st,
          mk: [attempt, ...st.mk].slice(0, 20),
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          stu: {
            ...prev.stu,
            [activeKey]: nextRecord,
          },
        };
      });

      if (nextRecord && authUserRef.current?.emailVerified) {
        void syncSingleRecordNow(nextRecord);
      }
      if (attempt.percent >= Math.round(PASS_THRESHOLD * 100)) {
        triggerConfetti();
      }
    },
    [commitDB, syncSingleRecordNow, triggerConfetti],
  );

  const saveIdeaNote = useCallback(
    (subjectId: SubjectId, note: string) => {
      if (!dbRef.current.cur) return;
      const activeKey = dbRef.current.cur;
      let nextRecord: StudentRecord | null = null;

      commitDB((prev) => {
        const raw = prev.stu[activeKey];
        if (!raw) return prev;
        const st = normalizeStudent(activeKey, raw);
        nextRecord = {
          ...st,
          notes: { ...(st.notes ?? {}), [subjectId]: note },
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          stu: {
            ...prev.stu,
            [activeKey]: nextRecord,
          },
        };
      });

      if (nextRecord) {
        scheduleCloudSync(nextRecord);
      }
    },
    [commitDB, scheduleCloudSync],
  );

  const exportDataJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rahla-mastery-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [db]);

  const importDataJson = useCallback(
    (rawJson: string): boolean => {
      try {
        const parsed = JSON.parse(rawJson);
        if (!parsed || typeof parsed !== 'object' || typeof parsed.stu !== 'object') {
          return false;
        }
        commitDB((prev) => ({
          stu: { ...prev.stu, ...parsed.stu },
          cur: parsed.cur ?? prev.cur,
        }));
        return true;
      } catch {
        return false;
      }
    },
    [commitDB],
  );

  const loginTeacher = useCallback((pin: string): boolean => {
    if (pin.trim() === '1234') {
      setTeacherAuth(true);
      return true;
    }
    return false;
  }, []);

  const logoutTeacher = useCallback(() => {
    setTeacherAuth(false);
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((d) => !d);
  }, []);

  return {
    tab,
    setTab,
    subject,
    setSubject,
    currentStudent,
    allStudents,
    teacherAuth,
    darkMode,
    toggleDarkMode,
    confettiKey,
    triggerConfetti,
    registerStudent,
    switchStudent,
    logoutStudent,
    deleteStudent,
    answerQuestion,
    retakeSkill,
    setFlashcardStatus,
    recordMockAttempt,
    saveIdeaNote,
    exportDataJson,
    importDataJson,
    loginTeacher,
    logoutTeacher,
    // Firebase Auth & Cloud Sync
    authUser,
    authReady,
    isAdminUser,
    cloudLoading,
    cloudError,
    signInWithGoogle,
    signOutGoogle,
    refreshCloudData,
  };
}
