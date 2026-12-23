import { useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { Building2, Cloud, LogOut, RefreshCw, UserCheck, UserPlus, Users } from 'lucide-react';
import { formatPct } from '../../data';
import { DEFAULT_SCHOOL } from '../../store/useAppStore';
import type { StudentRecord, TabId } from '../../types';
import { getStudentOverallStats } from '../../utils/schoolStats';

interface RegisterViewProps {
  student: StudentRecord | null;
  allStudents: StudentRecord[];
  authUser: User | null;
  cloudLoading: boolean;
  cloudError: string | null;
  onSignInGoogle: () => Promise<boolean>;
  onSignOutGoogle: () => Promise<void>;
  onRefreshCloud: () => Promise<void>;
  onRegister: (name: string, grade: string, cls: string, school: string) => boolean;
  onSwitch: (key: string) => void;
  onLogout: () => void;
  onNavigate: (tab: TabId) => void;
}

const GRADES = ['أول ثانوي', 'ثاني ثانوي', 'ثالث ثانوي'];

export function RegisterView({
  student,
  allStudents,
  authUser,
  cloudLoading,
  cloudError,
  onSignInGoogle,
  onSignOutGoogle,
  onRefreshCloud,
  onRegister,
  onSwitch,
  onLogout,
  onNavigate,
}: RegisterViewProps) {
  const [name, setName] = useState('');
  const [grade, setGrade] = useState(GRADES[0]);
  const [cls, setCls] = useState('١');
  const [school, setSchool] = useState(DEFAULT_SCHOOL);
  const [error, setError] = useState('');

  // Only show switchable student accounts owned locally / by this user (exclude read-only public leaderboard records)
  const switchableStudents = useMemo(
    () => allStudents.filter((s) => !s.cloudStats),
    [allStudents],
  );

  const knownSchools = useMemo(() => {
    const set = new Set<string>([DEFAULT_SCHOOL]);
    allStudents.forEach((s) => {
      if (s.school && s.school.trim()) set.add(s.school.trim());
    });
    return Array.from(set);
  }, [allStudents]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('الرجاء إدخال الاسم الكامل للطالبة.');
      return;
    }
    if (school.trim().length < 2) {
      setError('الرجاء إدخال اسم المدرسة.');
      return;
    }
    setError('');
    const ok = onRegister(name, grade, cls, school);
    if (ok) {
      setName('');
      onNavigate('ex');
    }
  };

  const cloudCard = (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--surface-alt)] text-[var(--primary)] flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[var(--ink)]">
              {authUser ? 'الحفظ السحابي مفعّل' : 'احفظي بياناتك في جميع الأجهزة'}
            </p>
            <p className="text-xs text-[var(--muted)]">
              {authUser
                ? `${authUser.email ?? authUser.displayName ?? 'حساب Google'} · تُحفظ الأسماء والمدارس سحابيًا`
                : 'سجّلي الدخول بحساب Google لحفظ اسمكِ ومدرستكِ وتقدمكِ مهما تغيّر المتصفح أو الجهاز.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {authUser ? (
            <>
              <button
                type="button"
                disabled={cloudLoading}
                onClick={() => void onRefreshCloud()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink)] hover:bg-[var(--border)]/40 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${cloudLoading ? 'animate-spin' : ''}`} />
                تحديث
              </button>
              <button
                type="button"
                onClick={() => void onSignOutGoogle()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--danger)]/40 text-[var(--danger)] hover:bg-[var(--danger)]/10 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                فصل الحساب
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void onSignInGoogle()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Cloud className="w-4 h-4" />
              الدخول بحساب Google
            </button>
          )}
        </div>
      </div>
      {cloudError && <p className="text-xs font-bold text-[var(--danger)]">{cloudError}</p>}
    </div>
  );

  if (student) {
    const overall = getStudentOverallStats(student);
    const otherStudents = switchableStudents.filter((s) => s.key !== student.key);

    return (
      <div className="space-y-5 max-w-2xl mx-auto">
        {cloudCard}

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-bold text-[var(--accent)] inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                {student.school ?? DEFAULT_SCHOOL}
              </p>
              <h2 className="text-2xl font-bold text-[var(--ink)]">أهلًا {student.name}</h2>
              <p className="text-xs text-[var(--muted)] tabular-nums">
                {student.grade} · فصل {student.cls} · مرات الدخول: {student.visits ?? 1}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[var(--surface-alt)] flex items-center justify-center text-[var(--primary)]">
              <UserCheck className="w-6 h-6" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1">
            <div className="rounded-xl bg-[var(--surface-alt)] p-3 text-center">
              <p className="text-xs text-[var(--muted)]">الأسئلة المجابة</p>
              <p className="text-xl font-extrabold text-[var(--primary)] tabular-nums mt-0.5">
                {overall.done}/{overall.total}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--surface-alt)] p-3 text-center">
              <p className="text-xs text-[var(--muted)]">الإتقان</p>
              <p className="text-xl font-extrabold text-[var(--success)] tabular-nums mt-0.5">
                {formatPct(overall.mastery)}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--surface-alt)] p-3 text-center">
              <p className="text-xs text-[var(--muted)]">محاولات التحصيلي</p>
              <p className="text-xl font-extrabold text-[var(--accent)] tabular-nums mt-0.5">
                {student.mk.length}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('ex')}
              className="px-4 py-2.5 rounded-lg text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 transition-opacity cursor-pointer"
            >
              ابدئي التدريبات
            </button>
            <button
              type="button"
              onClick={() => onNavigate('me')}
              className="px-4 py-2.5 rounded-lg text-sm font-bold border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink)] hover:bg-[var(--border)]/40 transition-colors cursor-pointer"
            >
              عرض إنجازاتي
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-bold border border-[var(--danger)]/40 text-[var(--danger)] hover:bg-[var(--danger)]/10 transition-colors cursor-pointer mr-auto"
            >
              <LogOut className="w-4 h-4" />
              تبديل / تسجيل خروج
            </button>
          </div>
        </div>

        {otherStudents.length > 0 && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--accent)]" />
              <h3 className="text-base font-bold text-[var(--ink)]">
                حسابات أخرى محفوظة لهذا المستخدم
              </h3>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {otherStudents.map((s) => {
                const st = getStudentOverallStats(s);
                return (
                  <div key={s.key} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[var(--ink)]">{s.name}</p>
                      <p className="text-xs text-[var(--muted)] tabular-nums">
                        {s.school ?? DEFAULT_SCHOOL} · {s.grade} · الإنجاز {formatPct(st.completion)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSwitch(s.key)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink)] hover:bg-[var(--primary)] hover:text-[var(--primary-ink)] transition-colors cursor-pointer"
                    >
                      دخول
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {cloudCard}

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[var(--surface-alt)] flex items-center justify-center text-[var(--primary)]">
            <UserPlus className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[var(--ink)]">دخول الطالبة</h2>
            <p className="text-xs text-[var(--muted)]">
              سجّلي اسمك ومدرستك لاحتساب مشاركتك في لوحة الشرف وتكريم المدرسة الأكثر دخولًا
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="stu-name" className="block text-sm font-bold text-[var(--ink)]">
              الاسم الكامل
            </label>
            <input
              id="stu-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: سارة محمد العتيبي"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="stu-school" className="block text-sm font-bold text-[var(--ink)]">
              المدرسة
            </label>
            <input
              id="stu-school"
              list="schools-list"
              type="text"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              placeholder="اكتبي اسم المدرسة..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
            />
            <datalist id="schools-list">
              {knownSchools.map((sc) => (
                <option key={sc} value={sc} />
              ))}
            </datalist>
            <p className="text-xs text-[var(--muted)]">
              تُرتَّب المدارس تلقائيًا حسب أكثر دخول وتفاعل لتكريم المدرسة الفائزة بشهادة شكر.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="stu-grade" className="block text-sm font-bold text-[var(--ink)]">
                الصف الدراسي
              </label>
              <select
                id="stu-grade"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="stu-cls" className="block text-sm font-bold text-[var(--ink)]">
                الفصل
              </label>
              <input
                id="stu-cls"
                type="text"
                value={cls}
                onChange={(e) => setCls(e.target.value)}
                placeholder="١"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
              />
            </div>
          </div>

          {error && <p className="text-sm font-semibold text-[var(--danger)]">{error}</p>}

          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 transition-opacity cursor-pointer"
          >
            حفظ وبدء الرحلة
          </button>
        </form>
      </div>

      {switchableStudents.length > 0 && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <h3 className="text-base font-bold text-[var(--ink)]">أو اختاري حسابًا مسجلًا سابقًا</h3>
          <div className="divide-y divide-[var(--border)]">
            {switchableStudents.map((s) => {
              const st = getStudentOverallStats(s);
              return (
                <div key={s.key} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[var(--ink)]">{s.name}</p>
                    <p className="text-xs text-[var(--muted)] tabular-nums">
                      {s.school ?? DEFAULT_SCHOOL} · {s.grade} · الإنجاز {formatPct(st.completion)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSwitch(s.key);
                      onNavigate('ex');
                    }}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[var(--surface-alt)] border border-[var(--border)] text-[var(--ink)] hover:bg-[var(--primary)] hover:text-[var(--primary-ink)] transition-colors cursor-pointer"
                  >
                    متابعة
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
