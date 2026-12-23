import { useRef, useState } from 'react';
import { Award, Building2, Download, Loader2, Maximize2, X } from 'lucide-react';
import { PASS_THRESHOLD, computeSubjectStats, formatPct } from '../../data';
import { DEFAULT_SCHOOL } from '../../store/useAppStore';
import type { StudentRecord, SubjectId, TabId } from '../../types';
import { exportElementToPdf } from '../../utils/pdfExport';
import { computeSchoolRankings } from '../../utils/schoolStats';
import { SchoolThankYouCertificate } from '../SchoolThankYouCertificate';
import { SubjectBar } from '../SubjectBar';

interface CertificatesViewProps {
  student: StudentRecord | null;
  allStudents: StudentRecord[];
  subject: SubjectId;
  onSelectSubject: (id: SubjectId) => void;
  onNavigate: (tab: TabId) => void;
}

export function CertificatesView({
  student,
  allStudents,
  subject,
  onSelectSubject,
  onNavigate,
}: CertificatesViewProps) {
  const [certMode, setCertMode] = useState<'student' | 'school'>('student');
  const [selectedSchoolIdx, setSelectedSchoolIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const certRef = useRef<HTMLDivElement | null>(null);

  const schoolRankings = computeSchoolRankings(allStudents);
  const activeSchoolRanking = schoolRankings[selectedSchoolIdx] ?? schoolRankings[0];

  const modeTabs = (
    <div className="no-print flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => setCertMode('student')}
        className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
          certMode === 'student'
            ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
            : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)]'
        }`}
      >
        <Award className="w-4 h-4" />
        شهادة إتقان الطالبة
      </button>
      <button
        type="button"
        onClick={() => setCertMode('school')}
        className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
          certMode === 'school'
            ? 'bg-[#B8860B] text-white'
            : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)]'
        }`}
      >
        <Building2 className="w-4 h-4" />
        شهادة شكر لأكثر مدرسة دخولًا
      </button>
    </div>
  );

  if (certMode === 'school') {
    return (
      <div className="space-y-5">
        {modeTabs}

        {!activeSchoolRanking ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--muted)]">
            لم تُسجَّل مدارس بعد. عند تسجيل الطالبات بأسماء مدارسهن ستصدر هنا شهادة الشكر تلقائيًا للمدرسة الأكثر دخولًا.
          </div>
        ) : (
          <div className="space-y-4">
            {schoolRankings.length > 1 && (
              <div className="no-print rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-wrap items-center gap-3">
                <label htmlFor="school-cert-sel" className="text-sm font-bold text-[var(--ink)]">
                  اختاري المدرسة للتكريم:
                </label>
                <select
                  id="school-cert-sel"
                  value={selectedSchoolIdx}
                  onChange={(e) => setSelectedSchoolIdx(Number(e.target.value))}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-sm text-[var(--ink)]"
                >
                  {schoolRankings.map((sc, idx) => (
                    <option key={sc.school} value={idx}>
                      المركز {idx + 1}: {sc.school} ({sc.totalVisits} دخول)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <SchoolThankYouCertificate
              ranking={activeSchoolRanking}
              rankPosition={selectedSchoolIdx + 1}
            />
          </div>
        )}
      </div>
    );
  }

  if (!student) {
    return (
      <div className="space-y-5">
        {modeTabs}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center space-y-4">
          <p className="text-base font-bold text-[var(--ink)]">
            سجّلي اسمك لعرض وحفظ شهادات الإتقان الخاصة بك.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('reg')}
            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] cursor-pointer"
          >
            تسجيل الطالبة
          </button>
        </div>
      </div>
    );
  }

  const stats = computeSubjectStats(subject, student.ans);
  const qualified = stats.done > 0 && stats.mastery >= PASS_THRESHOLD;
  const today = new Date().toLocaleDateString('ar-SA');

  const handleSavePdf = async () => {
    if (!certRef.current || pdfBusy) return;
    setPdfBusy(true);
    const safeName = student.name.replace(/[\\/:*?"<>|]/g, '').trim() || 'طالبة';
    await exportElementToPdf(certRef.current, {
      filename: `شهادة-${stats.meta.name}-${safeName}.pdf`,
      orientation: 'landscape',
    });
    setPdfBusy(false);
  };

  const renderCertificate = (withRef: boolean) => (
    <div
      ref={withRef ? certRef : undefined}
      className="print-surface relative rounded-3xl p-8 sm:p-12 text-center overflow-hidden shadow-lg border-2 border-[#D4789B]"
      style={{
        background: 'linear-gradient(135deg, #FFFFFF 0%, #FBF3F7 55%, #F8DCE6 100%)',
        color: '#4A1942',
      }}
    >
      <div className="absolute inset-3 rounded-2xl border-2 border-[#D4789B]/60 pointer-events-none" />
      <div className="relative z-10 space-y-5 max-w-2xl mx-auto">
        <div className="flex justify-center">
          <img src="/moe-logo.png" alt="شعار وزارة التعليم" className="h-14 w-auto object-contain" />
        </div>
        <p className="text-xs font-bold text-[#5B3852]">
          المملكة العربية السعودية · وزارة التعليم · {student.school ?? DEFAULT_SCHOOL}
        </p>
        <div className="flex justify-center">
          <Award className="w-10 h-10 text-[#9C3862]" />
        </div>
        <h2 className="font-calligraphy text-3xl sm:text-4xl font-extrabold text-[#4A1942] leading-relaxed">
          شهادة إتقان — {stats.meta.name}
        </h2>
        <p className="text-sm text-[#5B3852]">
          تُمنح بكل فخر واعتزاز للطالبة المتميزة
        </p>
        <p className="font-calligraphy text-2xl sm:text-4xl font-extrabold text-[#9C3862] border-b-2 border-dashed border-[#D4789B] inline-block px-8 pb-2 leading-relaxed">
          {student.name}
        </p>
        <p className="text-sm font-semibold text-[#4A1942]">
          {student.grade} · فصل {student.cls}
        </p>

        <div className="flex flex-wrap justify-center gap-3 pt-2 tabular-nums">
          <div className="rounded-2xl bg-[#4A1942] text-white px-5 py-3 min-w-[125px]">
            <span className="block text-2xl font-extrabold text-[#F5C2D4]">
              {formatPct(stats.mastery)}
            </span>
            <span className="text-xs">نسبة الإتقان</span>
          </div>
          <div className="rounded-2xl bg-[#4A1942] text-white px-5 py-3 min-w-[125px]">
            <span className="block text-2xl font-extrabold text-[#F5C2D4]">
              {formatPct(stats.completion)}
            </span>
            <span className="text-xs">نسبة الإنجاز</span>
          </div>
          <div className="rounded-2xl bg-[#4A1942] text-white px-5 py-3 min-w-[125px]">
            <span className="block text-2xl font-extrabold text-[#F5C2D4]">
              {stats.done}/{stats.total}
            </span>
            <span className="text-xs">الأسئلة المجابة</span>
          </div>
        </div>

        <p className="text-xs text-[#5B3852] pt-2">
          {qualified
            ? 'تحقق شرط الإتقان بنجاح (٨٠٪ فأكثر).'
            : 'بطاقة تشجيعية — واصلي التدريب لتحقيق إتقان ٨٠٪ فأكثر.'}
        </p>

        <div className="pt-4 flex flex-wrap justify-between items-end gap-4 text-xs text-[#4A1942] border-t border-[#D4789B]/40">
          <div className="text-right space-y-0.5">
            <p className="font-bold">إعداد وتصميم المنصة</p>
            <p className="text-[#9C3862] font-bold">أ. ماجده الزهراني</p>
          </div>
          <div className="text-center text-[#5B3852] tabular-nums">{today}</div>
          <div className="text-left space-y-0.5">
            <p className="font-bold">مديرة المدرسة</p>
            <p className="text-[#9C3862] font-bold">أ. ريم المالكي</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {modeTabs}
      <SubjectBar active={subject} onSelect={onSelectSubject} />

      <div className="no-print flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setZoomed(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-alt)] cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
          تكبير الشهادة
        </button>
        <button
          type="button"
          disabled={pdfBusy}
          onClick={handleSavePdf}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 disabled:opacity-60 cursor-pointer"
        >
          {pdfBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {pdfBusy ? 'جاري تجهيز PDF...' : 'حفظ الشهادة كـ PDF'}
        </button>
      </div>

      {renderCertificate(true)}

      {zoomed && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-4xl space-y-3">
            <div className="no-print flex justify-end gap-2">
              <button
                type="button"
                disabled={pdfBusy}
                onClick={handleSavePdf}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold bg-[#F5C2D4] text-[#240C20] cursor-pointer disabled:opacity-60"
              >
                {pdfBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                حفظ كـ PDF
              </button>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                className="p-2 rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderCertificate(false)}
          </div>
        </div>
      )}
    </div>
  );
}
