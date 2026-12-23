import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { computeOverallStats } from '../data';
import type { MockExamAttempt, StudentRecord } from '../types';
import { ADMIN_EMAIL, db } from './config';
import { OperationType, handleFirestoreError } from './errorHandler';

// Max lengths synchronized verbatim with firebase-blueprint.json
export const FIELD_LIMITS = {
  NAME_MAX: 120,
  SCHOOL_MAX: 160,
  GRADE_MAX: 40,
  CLS_MAX: 24,
  MOCK_MAX: 20,
  VISITS_MAX: 100000,
  ANS_MAX: 1000,
  PR_PO_MAX: 200,
  KN_MAX: 300,
  ER_MAX: 1000,
  NOTES_MAX: 20,
} as const;

const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

function clampString(val: string, fallback: string, maxLen: number): string {
  const cleaned = (val ?? '').trim().replace(/\s+/g, ' ');
  if (cleaned.length < 1) return fallback;
  return cleaned.slice(0, maxLen);
}

/**
 * Deterministic ASCII-safe Firestore document ID (matches ^[a-zA-Z0-9_\-]+$ and <= 128 chars).
 */
export function makeStudentDocId(ownerId: string, studentKey: string): string {
  const raw = `${ownerId}|${studentKey}`;
  let h1 = 0xdeadbeef ^ raw.length;
  let h2 = 0x41c6ce57 ^ raw.length;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hash = (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  const safeOwnerPrefix = ownerId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) || 'u';
  const id = `s_${safeOwnerPrefix}_${hash}`;
  return ID_PATTERN.test(id) ? id.slice(0, 128) : `s_${hash}`;
}

function boundRecord<T>(obj: Record<string, T> | undefined, maxKeys: number): Record<string, T> {
  if (!obj || typeof obj !== 'object') return {};
  const entries = Object.entries(obj).slice(0, maxKeys);
  return Object.fromEntries(entries);
}

function sanitizeMockList(mk: MockExamAttempt[] | undefined): MockExamAttempt[] {
  if (!Array.isArray(mk)) return [];
  return mk.slice(0, FIELD_LIMITS.MOCK_MAX).map((m) => ({
    id: String(m.id ?? '').slice(0, 64),
    subject: m.subject,
    date: String(m.date ?? '').slice(0, 40),
    score: Number.isFinite(m.score) ? Math.max(0, Math.round(m.score)) : 0,
    total: Number.isFinite(m.total) ? Math.max(1, Math.round(m.total)) : 1,
    percent: Number.isFinite(m.percent) ? Math.min(100, Math.max(0, Math.round(m.percent))) : 0,
    durationSec: Number.isFinite(m.durationSec) ? Math.max(0, Math.round(m.durationSec)) : 0,
  }));
}

export interface LeaderboardRecord {
  docId: string;
  ownerId: string;
  name: string;
  school: string;
  grade: string;
  cls: string;
  visits: number;
  answeredCount: number;
  correctCount: number;
  masteryPct: number;
  completionPct: number;
  updatedAt?: string;
}

/**
 * Atomically saves a student's full record (/students/{docId}) and non-PII
 * leaderboard summary (/leaderboard/{docId}) to Firestore.
 */
export async function saveStudentToCloud(
  ownerId: string,
  student: StudentRecord,
  existingDocId?: string,
  defaultSchool = 'الثانوية الثامنة بالطائف',
): Promise<string> {
  const docId = existingDocId && ID_PATTERN.test(existingDocId)
    ? existingDocId
    : makeStudentDocId(ownerId, student.key);

  const studentRef = doc(db, 'students', docId);
  const lbRef = doc(db, 'leaderboard', docId);

  const safeName = clampString(student.name, 'طالبة', FIELD_LIMITS.NAME_MAX);
  const finalName = safeName.length >= 2 ? safeName : `${safeName} طالبة`.slice(0, FIELD_LIMITS.NAME_MAX);
  const safeSchool = clampString(student.school ?? defaultSchool, defaultSchool, FIELD_LIMITS.SCHOOL_MAX);
  const finalSchool = safeSchool.length >= 2 ? safeSchool : defaultSchool;
  const safeGrade = clampString(student.grade, 'أول ثانوي', FIELD_LIMITS.GRADE_MAX);
  const safeCls = clampString(student.cls, '١', FIELD_LIMITS.CLS_MAX);
  const safeVisits = Math.min(
    FIELD_LIMITS.VISITS_MAX,
    Math.max(1, Math.round(student.visits ?? 1)),
  );

  const safeAns = boundRecord(student.ans, FIELD_LIMITS.ANS_MAX);
  const safePr = boundRecord(student.pr, FIELD_LIMITS.PR_PO_MAX);
  const safePo = boundRecord(student.po, FIELD_LIMITS.PR_PO_MAX);
  const safeKn = boundRecord(student.kn, FIELD_LIMITS.KN_MAX);
  const safeEr = boundRecord(student.er, FIELD_LIMITS.ER_MAX);
  const safeMk = sanitizeMockList(student.mk);
  const safeNotes = boundRecord(student.notes, FIELD_LIMITS.NOTES_MAX);

  const overall = computeOverallStats(safeAns);

  try {
    const existingSnap = await getDoc(studentRef);
    const exists = existingSnap.exists();
    const effectiveOwnerId = exists
      ? String(existingSnap.data().ownerId ?? ownerId)
      : ownerId;
    const createdAtVal = exists ? existingSnap.data().createdAt : serverTimestamp();

    const batch = writeBatch(db);

    const studentPayload = {
      ownerId: effectiveOwnerId,
      name: finalName,
      school: finalSchool,
      grade: safeGrade,
      cls: safeCls,
      visits: safeVisits,
      ans: safeAns,
      pr: safePr,
      po: safePo,
      kn: safeKn,
      er: safeEr,
      mk: safeMk,
      notes: safeNotes,
      createdAt: createdAtVal,
      updatedAt: serverTimestamp(),
    };

    const leaderboardPayload = {
      ownerId: effectiveOwnerId,
      isPublic: true,
      name: finalName,
      school: finalSchool,
      grade: safeGrade,
      cls: safeCls,
      visits: safeVisits,
      answeredCount: Math.min(2000, Math.max(0, overall.done)),
      correctCount: Math.min(2000, Math.max(0, overall.correct)),
      masteryPct: Math.min(100, Math.max(0, Math.round(overall.mastery * 100))),
      completionPct: Math.min(100, Math.max(0, Math.round(overall.completion * 100))),
      createdAt: createdAtVal,
      updatedAt: serverTimestamp(),
    };

    if (exists) {
      batch.update(studentRef, {
        name: studentPayload.name,
        school: studentPayload.school,
        grade: studentPayload.grade,
        cls: studentPayload.cls,
        visits: studentPayload.visits,
        ans: studentPayload.ans,
        pr: studentPayload.pr,
        po: studentPayload.po,
        kn: studentPayload.kn,
        er: studentPayload.er,
        mk: studentPayload.mk,
        notes: studentPayload.notes,
        updatedAt: serverTimestamp(),
      });
      batch.set(lbRef, leaderboardPayload, { merge: false });
    } else {
      batch.set(studentRef, studentPayload);
      batch.set(lbRef, leaderboardPayload);
    }

    await batch.commit();
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `students/${docId}`);
  }
}

export async function fetchOwnedStudents(
  uid: string,
  userEmail: string | null | undefined,
  emailVerified: boolean,
): Promise<Array<StudentRecord & { docId: string; ownerId: string }>> {
  const isAdmin = emailVerified && userEmail === ADMIN_EMAIL;
  try {
    const q = isAdmin
      ? query(collection(db, 'students'), limit(200))
      : query(collection(db, 'students'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const name = String(data.name ?? 'طالبة');
      const grade = String(data.grade ?? 'أول ثانوي');
      const cls = String(data.cls ?? '١');
      const school = String(data.school ?? 'الثانوية الثامنة بالطائف');
      const updatedRaw = data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : undefined;
      return {
        docId: d.id,
        ownerId: String(data.ownerId ?? uid),
        key: `${name}|${grade}|${cls}|${school}`,
        name,
        grade,
        cls,
        school,
        ans: (data.ans as Record<string, number>) ?? {},
        pr: (data.pr as Record<string, number>) ?? {},
        po: (data.po as Record<string, number>) ?? {},
        kn: (data.kn as Record<string, 'known' | 'review'>) ?? {},
        er: (data.er as Record<string, number>) ?? {},
        mk: Array.isArray(data.mk) ? (data.mk as MockExamAttempt[]) : [],
        notes: (data.notes as Record<string, string>) ?? {},
        visits: typeof data.visits === 'number' && data.visits > 0 ? data.visits : 1,
        updatedAt: updatedRaw,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'students');
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardRecord[]> {
  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('isPublic', '==', true),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const updatedRaw = data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : undefined;
      return {
        docId: d.id,
        ownerId: String(data.ownerId ?? ''),
        name: String(data.name ?? 'طالبة'),
        school: String(data.school ?? 'الثانوية الثامنة بالطائف'),
        grade: String(data.grade ?? 'أول ثانوي'),
        cls: String(data.cls ?? '١'),
        visits: typeof data.visits === 'number' && data.visits > 0 ? data.visits : 1,
        answeredCount: typeof data.answeredCount === 'number' ? data.answeredCount : 0,
        correctCount: typeof data.correctCount === 'number' ? data.correctCount : 0,
        masteryPct: typeof data.masteryPct === 'number' ? data.masteryPct : 0,
        completionPct: typeof data.completionPct === 'number' ? data.completionPct : 0,
        updatedAt: updatedRaw,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'leaderboard');
  }
}

export async function deleteStudentFromCloud(docId: string): Promise<void> {
  if (!ID_PATTERN.test(docId)) return;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'students', docId));
    batch.delete(doc(db, 'leaderboard', docId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `students/${docId}`);
  }
}
