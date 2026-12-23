import { ExternalLink, FolderOpen } from 'lucide-react';
import {
  BIO_PLAN_FOLDER_URL,
  PASS_THRESHOLD,
  PLAN_CHAPTERS,
  computeSubjectStats,
  formatPct,
} from '../../data';
import type { StudentRecord, SubjectId } from '../../types';
import { SubjectBar } from '../SubjectBar';

interface PlanViewProps {
  student: StudentRecord | null;
  subject: SubjectId;
  onSelectSubject: (id: SubjectId) => void;
}

export function PlanView({ student, subject, onSelectSubject }: PlanViewProps) {
  const stats = computeSubjectStats(subject, student?.ans ?? {});
  const remedial = stats.skills.filter((s) => s.done > 0 && s.ratio < PASS_THRESHOLD);
  const enrichment = stats.skills.filter((s) => s.done > 0 && s.ratio >= PASS_THRESHOLD);

  return (
    <div className="space-y-5">
      <SubjectBar active={subject} onSelect={onSelectSubject} />

      {/* Personal Remedial & Enrichment Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--danger)]/35 bg-[var(--surface)] p-5 space-y-3">
          <h3 className="text-lg font-bold text-[var(--ink)]">
            الخطة العلاجية — {stats.meta.name}
          </h3>
          {remedial.length === 0 ? (
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              {student
                ? 'لا توجد مراحل بحاجة لعلاج في هذه المادة حاليًا. تابعي التقدم!'
                : 'سجّلي دخولك وأكملي التدريبات لتظهر لك المراحل التي تحتاج لتقوية.'}
            </p>
          ) : (
            <ul className="space-y-2">
              {remedial.map((s) => (
                <li
                  key={s.skillIndex}
                  className="text-sm py-2 border-b border-[var(--border)] last:border-b-0 flex items-center justify-between gap-2"
                >
                  <span className="text-[var(--ink)] font-semibold">{s.name}</span>
                  <span className="text-xs font-bold text-[var(--danger)] tabular-nums shrink-0">
                    {formatPct(s.ratio)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--success)]/35 bg-[var(--surface)] p-5 space-y-3">
          <h3 className="text-lg font-bold text-[var(--ink)]">
            الخطة الإثرائية — {stats.meta.name}
          </h3>
          {enrichment.length === 0 ? (
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              المراحل التي تحققين فيها ٨٠٪ فأكثر ستظهر هنا مع توصيات إثرائية.
            </p>
          ) : (
            <ul className="space-y-2">
              {enrichment.map((s) => (
                <li
                  key={s.skillIndex}
                  className="text-sm py-2 border-b border-[var(--border)] last:border-b-0 flex items-center justify-between gap-2"
                >
                  <span className="text-[var(--ink)] font-semibold">{s.name}</span>
                  <span className="text-xs font-bold text-[var(--success)] tabular-nums shrink-0">
                    متقنة {formatPct(s.ratio)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Biology 1 Interactive Chapter Plan */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[var(--ink)]">
              خطة الأحياء التفاعلية وأوراق العمل
            </h3>
            <p className="text-xs text-[var(--muted)]">
              إعداد المعلمة حنان مباركي · أنشطة Wordwall وأوراق عمل Liveworksheets
            </p>
          </div>
          <a
            href={BIO_PLAN_FOLDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 whitespace-nowrap"
          >
            <FolderOpen className="w-4 h-4" />
            مجلد أوراق العمل
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {PLAN_CHAPTERS.map((ch) => (
            <div
              key={ch.chapter}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2.5"
            >
              <h4 className="text-sm font-bold text-[var(--primary)]">{ch.chapter}</h4>
              <p className="text-xs text-[var(--muted)] leading-relaxed">{ch.objective}</p>
              {ch.links.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {ch.links.map((lk) => (
                    <a
                      key={lk.url}
                      href={lk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] transition-colors"
                    >
                      <ExternalLink className="w-3 h-3 text-[var(--accent)]" />
                      {lk.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
