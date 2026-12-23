import { BarChart3 } from 'lucide-react';
import { SKILLS } from '../../data';
import type { StudentRecord } from '../../types';

interface ImpactViewProps {
  student: StudentRecord | null;
}

export function ImpactView({ student }: ImpactViewProps) {
  if (!student) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--muted)]">
        سجّلي دخولك وأعيدي محاولة إحدى المراحل لقياس الأثر بين الاختبار القبلي والبعدي.
      </div>
    );
  }

  const keys = Array.from(new Set([...Object.keys(student.pr), ...Object.keys(student.po)])).sort(
    (a, b) => Number(a) - Number(b),
  );

  const avgPre = keys.length
    ? Math.round(
        keys.reduce((acc, k) => acc + (student.pr[k] ?? 0), 0) /
          Math.max(1, keys.filter((k) => student.pr[k] !== undefined).length),
      )
    : 0;

  const postKeys = keys.filter((k) => student.po[k] !== undefined);
  const avgPost = postKeys.length
    ? Math.round(postKeys.reduce((acc, k) => acc + (student.po[k] ?? 0), 0) / postKeys.length)
    : 0;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-[var(--accent)]" />
          <div>
            <h2 className="text-xl font-bold text-[var(--ink)]">قياس الأثر (القبلي والبعدي)</h2>
            <p className="text-xs text-[var(--muted)]">
              مقارنة أدائك عند أول محاولة للمرحلة مقابل إعادة المحاولة بعد المراجعة
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
          <div className="rounded-xl bg-[var(--surface-alt)] p-4 text-center">
            <p className="text-xs text-[var(--muted)]">متوسط الاختبار القبلي</p>
            <p className="text-2xl font-extrabold text-[var(--accent)] mt-1">{avgPre}٪</p>
          </div>
          <div className="rounded-xl bg-[var(--surface-alt)] p-4 text-center">
            <p className="text-xs text-[var(--muted)]">متوسط الاختبار البعدي</p>
            <p className="text-2xl font-extrabold text-[var(--success)] mt-1">
              {postKeys.length ? `${avgPost}٪` : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-alt)] p-4 text-center">
            <p className="text-xs text-[var(--muted)]">مقدار التحسن</p>
            <p className="text-2xl font-extrabold text-[var(--primary)] mt-1">
              {postKeys.length ? `${avgPost - avgPre >= 0 ? '+' : ''}${avgPost - avgPre}٪` : '—'}
            </p>
          </div>
        </div>

        {keys.length === 0 ? (
          <div className="rounded-xl bg-[var(--bg)] p-6 text-center text-sm text-[var(--muted)]">
            لم تُسجَّل نتائج قبلية بعد. أكملي مرحلة واحدة في قسم التدريبات لتبدأ المقارنة تلقائيًا.
          </div>
        ) : (
          <div className="space-y-4">
            {keys.map((k) => {
              const pre = student.pr[k] ?? 0;
              const post = student.po[k];
              return (
                <div key={k} className="space-y-1.5 border-b border-[var(--border)] pb-3 last:border-b-0">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-[var(--ink)]">
                      {SKILLS[Number(k)] ?? `مرحلة ${Number(k) + 1}`}
                    </span>
                    <span className="text-xs tabular-nums text-[var(--muted)]">
                      قبلي: {pre}٪ {post !== undefined ? `· بعدي: ${post}٪` : ''}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2.5 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pre}%`, backgroundColor: 'var(--accent-soft)' }}
                      />
                    </div>
                    {post !== undefined && (
                      <div className="h-2.5 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${post}%`, backgroundColor: 'var(--success)' }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
