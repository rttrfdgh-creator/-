import { useRef, useState, type ChangeEvent } from 'react';
import { Download, ImagePlus, Loader2, Trash2, Trophy } from 'lucide-react';
import { formatPct } from '../data';
import { exportElementToPdf } from '../utils/pdfExport';
import type { SchoolRanking } from '../utils/schoolStats';

interface SchoolThankYouCertificateProps {
  ranking: SchoolRanking;
  rankPosition?: number;
}

const SCHOOL_LOGOS_KEY = 'jm2_school_logos';

function readStoredLogo(school: string): string | null {
  try {
    const map = JSON.parse(localStorage.getItem(SCHOOL_LOGOS_KEY) || '{}') as Record<
      string,
      string
    >;
    return map[school] || null;
  } catch {
    return null;
  }
}

function writeStoredLogo(school: string, dataUrl: string | null): void {
  try {
    const map = JSON.parse(localStorage.getItem(SCHOOL_LOGOS_KEY) || '{}') as Record<
      string,
      string
    >;
    if (dataUrl) map[school] = dataUrl;
    else delete map[school];
    localStorage.setItem(SCHOOL_LOGOS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function SchoolThankYouCertificate({
  ranking,
  rankPosition = 1,
}: SchoolThankYouCertificateProps) {
  const certRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [schoolLogo, setSchoolLogo] = useState<string | null>(() =>
    readStoredLogo(ranking.school),
  );
  const [lastSchool, setLastSchool] = useState(ranking.school);

  if (ranking.school !== lastSchool) {
    setLastSchool(ranking.school);
    setSchoolLogo(readStoredLogo(ranking.school));
  }

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (result) {
        setSchoolLogo(result);
        writeStoredLogo(ranking.school, result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveLogo = () => {
    setSchoolLogo(null);
    writeStoredLogo(ranking.school, null);
  };

  const handleSavePdf = async () => {
    if (!certRef.current || pdfBusy) return;
    setPdfBusy(true);
    const safeSchool = ranking.school.replace(/[\\/:*?"<>|]/g, '').trim() || 'مدرسة';
    await exportElementToPdf(certRef.current, {
      filename: `شهادة-شكر-${safeSchool}.pdf`,
      orientation: 'landscape',
    });
    setPdfBusy(false);
  };

  const today = new Date().toLocaleDateString('ar-SA');

  return (
    <div className="space-y-3">
      <div className="no-print flex flex-wrap items-center justify-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleLogoUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
        >
          <ImagePlus className="w-4 h-4" />
          {schoolLogo ? 'تغيير شعار المدرسة' : 'إضافة شعار المدرسة'}
        </button>
        {schoolLogo && (
          <button
            type="button"
            onClick={handleRemoveLogo}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold border border-[var(--danger)]/40 text-[var(--danger)] hover:bg-[var(--danger)]/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            إزالة الشعار
          </button>
        )}
        <button
          type="button"
          disabled={pdfBusy}
          onClick={handleSavePdf}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[#B8860B] text-white hover:bg-[#9C6E08] transition-colors disabled:opacity-60 cursor-pointer"
        >
          {pdfBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {pdfBusy ? 'جاري تجهيز PDF...' : 'حفظ شهادة الشكر كـ PDF'}
        </button>
      </div>

      <div
        ref={certRef}
        className="print-surface relative rounded-3xl p-8 sm:p-12 text-center overflow-hidden shadow-lg border-2 border-[#D9A74A]"
        style={{
          background: 'linear-gradient(135deg, #FFFFFF 0%, #FFF9EB 55%, #F8DCE6 100%)',
          color: '#4A1942',
        }}
      >
        <div className="absolute inset-3 rounded-2xl border-2 border-[#D9A74A]/65 pointer-events-none" />
        <div className="relative z-10 space-y-5 max-w-2xl mx-auto">
          <div className="flex items-center justify-center gap-5 flex-wrap">
            <img src="/moe-logo.png" alt="شعار وزارة التعليم" className="h-14 w-auto object-contain" />
            {schoolLogo && (
              <>
                <span className="h-10 w-px bg-[#D9A74A]/60" />
                <img
                  src={schoolLogo}
                  alt={`شعار ${ranking.school}`}
                  className="h-16 w-auto max-w-[140px] object-contain rounded-lg bg-white p-1 border border-[#D9A74A]/50"
                />
              </>
            )}
          </div>
          <p className="text-xs font-bold text-[#5B3852]">
            المملكة العربية السعودية · وزارة التعليم · منصة رحلة نحو الإتقان
          </p>
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-full bg-[#FFEBB3] border-2 border-[#D9A74A] flex items-center justify-center">
              <Trophy className="w-9 h-9 text-[#B8860B]" strokeWidth={1.8} />
            </div>
          </div>
          <h2 className="font-calligraphy text-3xl sm:text-4xl font-extrabold text-[#4A1942] leading-relaxed">
            شهادة شكر وتقدير للمدرسة الأكثر دخولًا
          </h2>
          <p className="text-sm text-[#5B3852] leading-relaxed">
            تتقدم منصة «رحلة نحو الإتقان» بخالص الشكر والتقدير لإدارة ومنسوبات وطالبات
          </p>
          <p className="font-calligraphy text-2xl sm:text-4xl font-extrabold text-[#9C6E08] border-b-2 border-dashed border-[#D9A74A] inline-block px-8 pb-2 leading-relaxed">
            {ranking.school}
          </p>
          <p className="text-sm text-[#4A1942] leading-relaxed">
            وذلك نظير تميّزها وتفاعلها الفعّال وتحقيقها{' '}
            <strong>المركز {rankPosition === 1 ? 'الأول' : rankPosition}</strong>{' '}
            بين المدارس المشاركة على المنصة، متمنين لهن دوام التفوق والريادة.
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-1 tabular-nums">
            <div className="rounded-2xl bg-[#4A1942] text-white px-5 py-3 min-w-[125px]">
              <span className="block text-2xl font-extrabold text-[#FFD97D]">
                {ranking.totalVisits}
              </span>
              <span className="text-xs">إجمالي مرات الدخول</span>
            </div>
            <div className="rounded-2xl bg-[#4A1942] text-white px-5 py-3 min-w-[125px]">
              <span className="block text-2xl font-extrabold text-[#FFD97D]">
                {ranking.studentsCount}
              </span>
              <span className="text-xs">عدد الطالبات</span>
            </div>
            <div className="rounded-2xl bg-[#4A1942] text-white px-5 py-3 min-w-[125px]">
              <span className="block text-2xl font-extrabold text-[#FFD97D]">
                {formatPct(ranking.avgMastery)}
              </span>
              <span className="text-xs">متوسط الإتقان</span>
            </div>
          </div>

          <div className="pt-4 flex flex-wrap justify-between items-end gap-4 text-xs text-[#4A1942] border-t border-[#D9A74A]/45">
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
    </div>
  );
}
