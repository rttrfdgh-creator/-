import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import {
  PASS_THRESHOLD,
  QUESTIONS,
  SKILLS,
  computeSkillStats,
  computeSubjectStats,
  formatPct,
  getSubjectMeta,
} from '../../data';
import type { StudentRecord, SubjectId, TabId } from '../../types';
import { SubjectBar } from '../SubjectBar';

interface ExercisesViewProps {
  student: StudentRecord | null;
  subject: SubjectId;
  onSelectSubject: (id: SubjectId) => void;
  onAnswer: (questionId: number, optionIndex: number) => void;
  onRetakeSkill: (skillIndex: number) => void;
  onNavigate: (tab: TabId) => void;
}

export function ExercisesView({
  student,
  subject,
  onSelectSubject,
  onAnswer,
  onRetakeSkill,
  onNavigate,
}: ExercisesViewProps) {
  const [selectedSkill, setSelectedSkill] = useState<number>(-1);
  const [showOnlyUnanswered, setShowOnlyUnanswered] = useState<boolean>(false);
  const meta = getSubjectMeta(subject);

  const effectiveSkill =
    selectedSkill === -1 || meta.skillIndices.includes(selectedSkill)
      ? selectedSkill
      : -1;

  const subjectStats = useMemo(
    () => computeSubjectStats(subject, student?.ans ?? {}),
    [subject, student?.ans],
  );

  const visibleQuestions = useMemo(() => {
    const base = QUESTIONS.filter((q) => {
      if (!meta.skillIndices.includes(q.sk)) return false;
      if (effectiveSkill !== -1 && q.sk !== effectiveSkill) return false;
      return true;
    });
    if (showOnlyUnanswered && student) {
      return base.filter((q) => student.ans[String(q.id)] === undefined);
    }
    return base;
  }, [meta.skillIndices, effectiveSkill, showOnlyUnanswered, student]);

  const activeSkillStats =
    effectiveSkill !== -1 ? computeSkillStats(effectiveSkill, student?.ans ?? {}) : null;

  if (!student) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center space-y-4">
        <p className="text-base font-bold text-[var(--ink)]">
          سجّلي اسمك أولًا لبدء التدريبات وحفظ نتائجك.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('reg')}
          className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 transition-opacity cursor-pointer"
        >
          الانتقال لتسجيل الطالبة
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <SubjectBar
        active={subject}
        onSelect={(id) => {
          onSelectSubject(id);
          setSelectedSkill(-1);
        }}
      />

      {/* Filter & Progress Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="skill-select" className="block text-sm font-bold text-[var(--ink)]">
              اختاري المرحلة ({meta.name})
            </label>
            <select
              id="skill-select"
              value={effectiveSkill}
              onChange={(e) => setSelectedSkill(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
            >
              <option value={-1}>كل مراحل {meta.name} ({subjectStats.total} سؤالًا)</option>
              {subjectStats.skills.map((sk) => (
                <option key={sk.skillIndex} value={sk.skillIndex}>
                  {sk.name} — {sk.done}/{sk.total}
                  {sk.done > 0 ? ` (${formatPct(sk.ratio)})` : ''}
                </option>
              ))}
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={showOnlyUnanswered}
              onChange={(e) => setShowOnlyUnanswered(e.target.checked)}
              className="w-4 h-4 accent-[var(--primary)]"
            />
            الأسئلة غير المجابة فقط
          </label>
        </div>

        {/* Summary bar */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <span className="text-[var(--muted)]">
              {activeSkillStats
                ? `${activeSkillStats.name} · تم حل ${activeSkillStats.done} من ${activeSkillStats.total}`
                : `${meta.name} · تم حل ${subjectStats.done} من ${subjectStats.total}`}
            </span>
            <span className="font-bold text-[var(--primary)]">
              الإتقان:{' '}
              {formatPct(activeSkillStats ? activeSkillStats.ratio : subjectStats.mastery)}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--surface-alt)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.round(
                  (activeSkillStats
                    ? activeSkillStats.total > 0
                      ? activeSkillStats.done / activeSkillStats.total
                      : 0
                    : subjectStats.completion) * 100,
                )}%`,
                backgroundColor:
                  (activeSkillStats ? activeSkillStats.ratio : subjectStats.mastery) >=
                  PASS_THRESHOLD
                    ? 'var(--success)'
                    : 'var(--accent-soft)',
              }}
            />
          </div>
        </div>

        {/* Retake Skill Action */}
        {activeSkillStats && activeSkillStats.done > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[var(--border)]">
            <span className="text-xs text-[var(--muted)] tabular-nums">
              {student.pr[String(activeSkillStats.skillIndex)] !== undefined
                ? `الاختبار القبلي المسجل: ${student.pr[String(activeSkillStats.skillIndex)]}٪`
                : 'عند إعادة المحاولة تُحفظ نتيجتك الحالية كاختبار قبلي للمقارنة.'}
            </span>
            <button
              type="button"
              onClick={() => onRetakeSkill(activeSkillStats.skillIndex)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink)] hover:bg-[var(--primary)] hover:text-[var(--primary-ink)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              إعادة محاولة المرحلة (اختبار بعدي)
            </button>
          </div>
        )}
      </div>

      {/* Question List */}
      {visibleQuestions.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
          لا توجد أسئلة متبقية ضمن هذا الفلتر. أحسنتِ!
        </div>
      ) : (
        <div className="space-y-4">
          {visibleQuestions.slice(0, 60).map((q, idx) => {
            const chosen = student.ans[String(q.id)];
            const answered = chosen !== undefined;
            const isCorrect = answered && chosen === q.a;
            const skillLabel = SKILLS[q.sk]?.replace(/^[٠-٩أ-ي]+\.\s*/, '') ?? '';

            return (
              <article
                key={q.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-sm sm:text-base font-bold text-[var(--ink)] leading-relaxed flex-1">
                    <span className="text-[var(--accent)] tabular-nums ml-1.5">
                      {idx + 1}.
                    </span>
                    {q.t}
                  </p>
                  {skillLabel && (
                    <span className="text-xs text-[var(--muted)] shrink-0">
                      {skillLabel}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.o.map((opt, oi) => {
                    let cls =
                      'border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--accent)]';
                    if (answered) {
                      if (oi === q.a) {
                        cls =
                          'border-[var(--success)] bg-[var(--success)] text-white font-bold';
                      } else if (oi === chosen) {
                        cls =
                          'border-[var(--danger)] bg-[var(--danger)] text-white font-bold';
                      } else {
                        cls =
                          'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] opacity-70';
                      }
                    }

                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={answered}
                        onClick={() => onAnswer(q.id, oi)}
                        className={`text-right px-4 py-2.5 rounded-xl border text-sm transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div
                    className={`rounded-xl p-3 text-sm flex items-start gap-2.5 border ${
                      isCorrect
                        ? 'bg-[var(--success)]/10 border-[var(--success)]/30 text-[var(--ink)]'
                        : 'bg-[var(--danger)]/10 border-[var(--danger)]/30 text-[var(--ink)]'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[var(--danger)] shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <p className="font-bold">
                        {isCorrect
                          ? 'إجابة صحيحة، أحسنتِ!'
                          : `إجابة غير صحيحة. الإجابة الصحيحة: ${q.o[q.a]}`}
                      </p>
                      {q.x && <p className="text-xs text-[var(--muted)] leading-relaxed">{q.x}</p>}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
          {visibleQuestions.length > 60 && (
            <p className="text-center text-xs text-[var(--muted)] py-2">
              يُعرض أول ٦٠ سؤالًا — اختاري مرحلة محددة لعرض بقية الأسئلة ({visibleQuestions.length} إجماليًا).
            </p>
          )}
        </div>
      )}
    </div>
  );
}
