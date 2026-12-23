import { useEffect, useState } from 'react';
import { Calendar, Clock, Eye } from 'lucide-react';

interface LiveClockBannerProps {
  totalStudentVisits: number;
}

const VISITS_KEY = 'jm2_platform_visits';
const SESSION_KEY = 'jm2_visit_counted';

function getAndIncrementVisits(): number {
  try {
    const raw = Number(localStorage.getItem(VISITS_KEY) || '0');
    const safe = Number.isFinite(raw) && raw >= 0 ? raw : 0;
    if (!sessionStorage.getItem(SESSION_KEY)) {
      const next = safe + 1;
      localStorage.setItem(VISITS_KEY, String(next));
      sessionStorage.setItem(SESSION_KEY, '1');
      return next;
    }
    return safe > 0 ? safe : 1;
  } catch {
    return 1;
  }
}

export function LiveClockBanner({ totalStudentVisits }: LiveClockBannerProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [localVisits] = useState<number>(() => getAndIncrementVisits());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const displayVisits = Math.max(localVisits, totalStudentVisits);

  const timeStr = now.toLocaleTimeString('ar-SA', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  let hijriDate = '';
  try {
    hijriDate = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  } catch {
    hijriDate = now.toLocaleDateString('ar-SA');
  }

  const gregorianDate = now.toLocaleDateString('ar-SA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm shadow-xs">
      {/* Live Clock */}
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-[#0B4F3B]/10 text-[#0B4F3B] dark:bg-[#198754]/25 dark:text-[#8BE0B9] flex items-center justify-center shrink-0">
          <Clock className="w-4 h-4" />
        </div>
        <div>
          <p className="text-[11px] font-semibold text-[var(--muted)]">الوقت الآن</p>
          <p className="font-extrabold text-[var(--ink)] tabular-nums leading-tight" dir="ltr">
            {timeStr}
          </p>
        </div>
      </div>

      {/* Hijri & Gregorian Calendar */}
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-[var(--surface-alt)] text-[var(--primary)] flex items-center justify-center shrink-0">
          <Calendar className="w-4 h-4" />
        </div>
        <div>
          <p className="font-bold text-[var(--ink)] leading-tight">{hijriDate}</p>
          <p className="text-[11px] text-[var(--muted)] tabular-nums leading-tight">
            الموافق {gregorianDate} م
          </p>
        </div>
      </div>

      {/* Total Visits Counter */}
      <div className="flex items-center gap-2.5 rounded-xl bg-[#FFF9EB] dark:bg-[#3A2B12]/60 border border-[#D9A74A]/60 px-3.5 py-2">
        <Eye className="w-4 h-4 text-[#9C6E08] dark:text-[#FFD97D] shrink-0" />
        <div className="tabular-nums">
          <span className="text-[11px] font-semibold text-[#8C6106] dark:text-[#FFD97D] block leading-tight">
            عدّاد الزيارات
          </span>
          <span className="text-base font-extrabold text-[#4A1942] dark:text-white leading-tight">
            {displayVisits.toLocaleString('ar-SA')}
          </span>
        </div>
      </div>
    </section>
  );
}
