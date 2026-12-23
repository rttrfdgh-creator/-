import { useState } from 'react';
import { Award, Building2, Cloud, Medal, RefreshCw, Star, Trophy, X } from 'lucide-react';
import { formatPct } from '../../data';
import { DEFAULT_SCHOOL } from '../../store/useAppStore';
import type { StudentRecord } from '../../types';
import { computeStudentBadges } from '../../utils/badges';
import {
  computeSchoolRankings,
  getStudentOverallStats,
  type SchoolRanking,
} from '../../utils/schoolStats';
import { SchoolThankYouCertificate } from '../SchoolThankYouCertificate';

interface HonorBoardViewProps {
  allStudents: StudentRecord[];
  currentKey: string | null;
  cloudSignedIn: boolean;
  cloudLoading: boolean;
  onSignInGoogle: () => Promise<boolean>;
  onRefreshCloud: () => Promise<void>;
}

export function HonorBoardView({
  allStudents,
  currentKey,
  cloudSignedIn,
  cloudLoading,
  onSignInGoogle,
  onRefreshCloud,
}: HonorBoardViewProps) {
  const [certTarget, setCertTarget] = useState<{ ranking: SchoolRanking; rank: number } | null>(null);

  const ranked = [...allStudents]
    .map((s) => ({
      student: s,
      stats: getStudentOverallStats(s),
      visits: s.visits ?? 1,
    }))
    .sort((a, b) => {
      if (b.stats.correct !== a.stats.correct) return b.stats.correct - a.stats.correct;
      if (b.visits !== a.visits) return b.visits - a.visits;
      return b.stats.mastery - a.stats.mastery;
    });

  const mostActive = [...ranked].sort((a, b) => {
    if (b.visits !== a.visits) return b.visits - a.visits;
    return b.stats.done - a.stats.done;
  })[0];

  const schoolRankings = computeSchoolRankings(allStudents);
  const topSchool = schoolRankings[0];

  const champion = ranked[0];
  const topThree = ranked.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Cloud Sync Action Bar */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--muted)]">
          <Cloud className="w-4 h-4 text-[var(--primary)]" />
          {cloudSignedIn
            ? 'تعرض لوحة الشرف الآن بيانات الطالبات والمدارس المحفوظة سحابيًا.'
            : 'سجّلي الدخول بحساب Google لعرض ترتيب جميع الطالبات والمدارس من كل الأجهزة.'}
        </div>
        {cloudSignedIn ? (
          <button
            type="button"
            disabled={cloudLoading}
            onClick={() => void onRefreshCloud()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink)] cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${cloudLoading ? 'animate-spin' : ''}`} />
            تحديث الترتيب
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void onSignInGoogle()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 cursor-pointer"
          >
            <Cloud className="w-3.5 h-3.5" />
            الدخول بحساب Google
          </button>
        )}
      </div>

      {/* Golden Trophy Champion Spotlight */}
      {champion && (
        <section
          className="rounded-3xl border-2 border-[#D9A74A] p-6 sm:p-8 text-center relative overflow-hidden shadow-md"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(235, 194, 102, 0.32), transparent 60%), linear-gradient(145deg, #4A1942 0%, #6B2A5E 100%)',
            color: '#FFFFFF',
          }}
        >
          <div className="flex flex-col items-center gap-3 max-w-xl mx-auto">
            <div className="w-20 h-20 rounded-full bg-[#EBC266]/20 border-2 border-[#EBC266] flex items-center justify-center shadow-inner">
              <Trophy className="w-11 h-11 text-[#FFD97D]" strokeWidth={1.8} />
            </div>
            <p className="text-sm font-bold text-[#FFD97D]">
              بطلة لوحة الشرف · الأولى على المنصة
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-relaxed">
              {champion.student.name}
            </h2>
            <p className="text-sm text-[#F5C2D4]">
              {champion.student.school ?? DEFAULT_SCHOOL} · {champion.student.grade} · فصل{' '}
              {champion.student.cls}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-sm tabular-nums">
              <span className="rounded-xl bg-white/12 px-4 py-2 font-bold">
                الإجابات الصحيحة: {champion.stats.correct}
              </span>
              <span className="rounded-xl bg-white/12 px-4 py-2 font-bold">
                الإتقان: {formatPct(champion.stats.mastery)}
              </span>
              <span className="rounded-xl bg-white/12 px-4 py-2 font-bold">
                عدد الدخول: {champion.visits}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Most Active School Spotlight */}
      {topSchool && (
        <section className="rounded-2xl border-2 border-[#D9A74A] bg-[var(--surface)] p-5 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-center md:text-right">
            <div className="w-14 h-14 rounded-2xl bg-[#FFEBB3] border border-[#D9A74A] text-[#B8860B] flex items-center justify-center shrink-0">
              <Building2 className="w-7 h-7" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-[#B8860B] dark:text-[#FFD97D]">
                المدرسة الأكثر دخولًا وتفاعلًا (الأولى للتكريم)
              </p>
              <h3 className="text-xl font-extrabold text-[var(--ink)]">{topSchool.school}</h3>
              <p className="text-xs text-[var(--muted)] tabular-nums">
                {topSchool.totalVisits} مرات دخول · {topSchool.studentsCount} طالبة · متوسط الإتقان{' '}
                {formatPct(topSchool.avgMastery)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCertTarget({ ranking: topSchool, rank: 1 })}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#B8860B] text-white hover:bg-[#9C6E08] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            شهادة شكر للمدرسة
          </button>
        </section>
      )}

      {/* Most Active Student Strip (Platform Star) */}
      {mostActive && (
        <div className="rounded-2xl border-2 border-[#D9A74A]/80 bg-[var(--surface)] p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 text-center sm:text-right">
            <div className="w-12 h-12 rounded-2xl bg-[#FFEBB3] border border-[#D9A74A] text-[#9C6E08] flex items-center justify-center shrink-0">
              <Star className="w-6 h-6 fill-[#FFD97D]" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#9C6E08] dark:text-[#FFD97D]">
                نجمة المنصة · الطالبة الأكثر دخولًا وتفاعلًا
              </p>
              <p className="text-lg font-extrabold text-[var(--ink)]">{mostActive.student.name}</p>
            </div>
          </div>
          <div className="text-sm font-bold text-[var(--primary)] tabular-nums text-center sm:text-left">
            {mostActive.visits} مرات دخول ·{' '}
            {computeStudentBadges(mostActive.student, allStudents).filter((b) => b.earned).length}{' '}
            أوسمة مكتسبة
          </div>
        </div>
      )}

      {/* Top 3 Podium */}
      {topThree.length > 1 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((entry, idx) => {
            const medalColors = [
              'border-[#D9A74A] text-[#B8860B] dark:text-[#FFD97D]',
              'border-[#9AA5B1] text-[#52606D] dark:text-[#CBD2D9]',
              'border-[#CD7F32] text-[#9C5221] dark:text-[#F0B27A]',
            ];
            const labels = ['المركز الأول', 'المركز الثاني', 'المركز الثالث'];
            return (
              <div
                key={entry.student.key}
                className={`rounded-2xl border-2 bg-[var(--surface)] p-5 text-center space-y-2 ${medalColors[idx]}`}
              >
                <div className="flex justify-center">
                  {idx === 0 ? (
                    <Trophy className="w-8 h-8" />
                  ) : idx === 1 ? (
                    <Medal className="w-8 h-8" />
                  ) : (
                    <Award className="w-8 h-8" />
                  )}
                </div>
                <p className="text-xs font-bold">{labels[idx]}</p>
                <p className="text-base font-extrabold text-[var(--ink)]">{entry.student.name}</p>
                <p className="text-xs text-[var(--muted)]">
                  {entry.student.school ?? DEFAULT_SCHOOL}
                </p>
                <p className="text-xs text-[var(--muted)] tabular-nums">
                  إتقان {formatPct(entry.stats.mastery)} · {entry.stats.correct} إجابة صحيحة
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* School Rankings Table */}
      {schoolRankings.length > 0 && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <h2 className="text-xl font-bold text-[var(--ink)]">ترتيب المدارس المشاركة</h2>
              <p className="text-xs text-[var(--muted)]">
                المدارس مرتبة حسب إجمالي مرات الدخول لتكريم المدرسة الأكثر تفاعلًا بشهادة شكر
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs text-[var(--muted)]">
                  <th className="py-3 text-right font-bold">المركز</th>
                  <th className="py-3 text-right font-bold">المدرسة</th>
                  <th className="py-3 text-right font-bold">عدد الطالبات</th>
                  <th className="py-3 text-right font-bold">إجمالي الدخول</th>
                  <th className="py-3 text-right font-bold">متوسط الإتقان</th>
                  <th className="py-3 text-right font-bold">تكريم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] tabular-nums">
                {schoolRankings.map((sc, idx) => (
                  <tr key={sc.school} className={idx === 0 ? 'bg-[var(--surface-alt)]/60 font-bold' : ''}>
                    <td className="py-3 font-extrabold text-[var(--primary)] whitespace-nowrap">
                      {idx === 0 ? '🏆 الأول' : idx + 1}
                    </td>
                    <td className="py-3 font-bold">{sc.school}</td>
                    <td className="py-3">{sc.studentsCount}</td>
                    <td className="py-3 font-extrabold text-[#B8860B] dark:text-[#FFD97D]">
                      {sc.totalVisits}
                    </td>
                    <td className="py-3 text-[var(--success)] font-bold">
                      {formatPct(sc.avgMastery)}
                    </td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => setCertTarget({ ranking: sc, rank: idx + 1 })}
                        className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        شهادة شكر
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full Student Leaderboard Table */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Trophy className="w-6 h-6 text-[#C9A24D]" />
          <div>
            <h2 className="text-xl font-bold text-[var(--ink)]">لوحة الشرف الكاملة للطالبات</h2>
            <p className="text-xs text-[var(--muted)]">
              ترتيب الطالبات المسجلات حسب الإتقان وعدد مرات الدخول
            </p>
          </div>
        </div>

        {ranked.length === 0 ? (
          <div className="rounded-xl bg-[var(--bg)] p-8 text-center text-sm text-[var(--muted)]">
            لم تُسجَّل طالبات بعد. سجّلي اسمك ومدرستك وابدئي التدريبات لتظهري في لوحة الشرف وتحملي الكأس!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs text-[var(--muted)]">
                  <th className="py-3 text-right font-bold">الترتيب</th>
                  <th className="py-3 text-right font-bold">اسم الطالبة</th>
                  <th className="py-3 text-right font-bold">المدرسة</th>
                  <th className="py-3 text-right font-bold">الصف والفصل</th>
                  <th className="py-3 text-right font-bold">مرات الدخول</th>
                  <th className="py-3 text-right font-bold">الإجابات الصحيحة</th>
                  <th className="py-3 text-right font-bold">الإتقان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] tabular-nums">
                {ranked.map(({ student, stats, visits }, idx) => (
                  <tr
                    key={student.key}
                    className={
                      student.key === currentKey ? 'bg-[var(--surface-alt)] font-bold' : ''
                    }
                  >
                    <td className="py-3 font-extrabold text-[var(--primary)] whitespace-nowrap">
                      {idx === 0 ? '🏆 الأول' : idx === 1 ? '🥈 الثاني' : idx === 2 ? '🥉 الثالث' : idx + 1}
                    </td>
                    <td className="py-3">{student.name}</td>
                    <td className="py-3 text-[var(--muted)]">{student.school ?? DEFAULT_SCHOOL}</td>
                    <td className="py-3 text-[var(--muted)]">
                      {student.grade} · {student.cls}
                    </td>
                    <td className="py-3 font-semibold">{visits}</td>
                    <td className="py-3">{stats.correct}</td>
                    <td className="py-3 font-bold text-[var(--success)]">
                      {formatPct(stats.mastery)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* School Thank-You Certificate Modal */}
      {certTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-4xl space-y-3">
            <div className="flex justify-end no-print">
              <button
                type="button"
                onClick={() => setCertTarget(null)}
                className="p-2 rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <SchoolThankYouCertificate ranking={certTarget.ranking} rankPosition={certTarget.rank} />
          </div>
        </div>
      )}
    </div>
  );
}
