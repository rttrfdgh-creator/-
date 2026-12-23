import { Award, CheckCircle2, Star } from 'lucide-react';
import {
  PASS_THRESHOLD,
  SUBJECTS,
  computeSubjectStats,
  formatPct,
} from '../../data';
import type { StudentRecord, SubjectId, TabId } from '../../types';
import { BADGE_TONE_CLASSES, computeStudentBadges } from '../../utils/badges';
import { SubjectBar } from '../SubjectBar';

interface AchievementsViewProps {
  student: StudentRecord | null;
  allStudents: StudentRecord[];
  subject: SubjectId;
  onSelectSubject: (id: SubjectId) => void;
  onNavigate: (tab: TabId) => void;
}

export function AchievementsView({
  student,
  allStudents,
  subject,
  onSelectSubject,
  onNavigate,
}: AchievementsViewProps) {
  if (!student) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center space-y-4">
        <p className="text-base font-bold text-[var(--ink)]">
          سجّلي اسمك لعرض بطاقة إنجازاتك والأختام التي حققتِها.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('reg')}
          className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] cursor-pointer"
        >
          تسجيل الطالبة
        </button>
      </div>
    );
  }

  const active = computeSubjectStats(subject, student.ans);
  const pct = Math.round(active.mastery * 100);
  const ringBg = `conic-gradient(var(--success) ${pct * 3.6}deg, var(--surface-alt) 0deg)`;

  return (
    <div className="space-y-5">
      <SubjectBar active={subject} onSelect={onSelectSubject} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Progress Ring Card */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 flex flex-col items-center text-center gap-3">
          <div
            className="w-32 h-32 rounded-full flex items-center justify-center p-2.5"
            style={{ background: ringBg }}
          >
            <div className="w-full h-full rounded-full bg-[var(--surface)] flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-[var(--primary)] tabular-nums">
                {pct}٪
              </span>
              <span className="text-[11px] text-[var(--muted)]">إتقان</span>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-bold text-[var(--ink)]">{student.name}</h3>
            <p className="text-xs text-[var(--muted)]">
              {student.grade} · فصل {student.cls} · {active.meta.name}
            </p>
          </div>
          <p className="text-sm text-[var(--muted)] tabular-nums">
            أتممتِ {active.done} من {active.total} سؤالًا
          </p>
        </div>

        {/* All Subjects Mastery Bars */}
        <div className="lg:col-span-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[var(--accent)]" />
            <h3 className="text-lg font-bold text-[var(--ink)]">ملخص إنجازاتك عبر المواد</h3>
          </div>
          <div className="space-y-3.5">
            {SUBJECTS.map((s) => {
              const st = computeSubjectStats(s.id, student.ans);
              return (
                <div key={s.id} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-[var(--ink)]">{s.name}</span>
                    <span className="text-xs text-[var(--muted)] tabular-nums">
                      إنجاز {formatPct(st.completion)} · إتقان {formatPct(st.mastery)}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.round(st.mastery * 100)}%`,
                        backgroundColor:
                          st.mastery >= PASS_THRESHOLD ? 'var(--success)' : 'var(--accent-soft)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Encouraging Activity Badges */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-[#B8860B] fill-[#FFD97D]" />
            <h3 className="text-lg font-bold text-[var(--ink)]">أوسمتك التشجيعية</h3>
          </div>
          <span className="text-xs font-bold text-[var(--muted)] tabular-nums">
            مرات الدخول: {student.visits ?? 1}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {computeStudentBadges(student, allStudents).map((b) => {
            const Icon = b.icon;
            const tone = BADGE_TONE_CLASSES[b.tone];
            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-4 text-center space-y-1.5 ${
                  b.earned
                    ? `${tone.card} shadow-sm`
                    : 'border-dashed border-[var(--border)] bg-[var(--bg)] opacity-70'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-full mx-auto flex items-center justify-center ${
                    b.earned ? tone.iconWrap : 'bg-[var(--surface-alt)] text-[var(--muted)]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <p
                  className={`text-sm font-extrabold ${
                    b.earned ? tone.text : 'text-[var(--ink)]'
                  }`}
                >
                  {b.title}
                </p>
                <p className="text-xs text-[var(--muted)]">{b.hint}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Earned Mastery Stamps */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <h3 className="text-lg font-bold text-[var(--ink)]">
          أختام إتقان مراحل {active.meta.name}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {active.skills.map((sk) => {
            const mastered = sk.done > 0 && sk.ratio >= PASS_THRESHOLD;
            return (
              <div
                key={sk.skillIndex}
                className={`rounded-xl border p-3.5 text-center space-y-1 ${
                  mastered
                    ? 'border-[var(--accent-soft)] bg-[var(--surface-alt)]'
                    : 'border-dashed border-[var(--border)] bg-[var(--bg)] opacity-75'
                }`}
              >
                <div className="flex justify-center">
                  <CheckCircle2
                    className={`w-5 h-5 ${
                      mastered ? 'text-[var(--success)]' : 'text-[var(--muted)]/50'
                    }`}
                  />
                </div>
                <p className="text-xs font-bold text-[var(--ink)] line-clamp-2">{sk.name}</p>
                <p className="text-xs tabular-nums text-[var(--muted)]">
                  {sk.done > 0 ? formatPct(sk.ratio) : 'لم تبدأ'}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
