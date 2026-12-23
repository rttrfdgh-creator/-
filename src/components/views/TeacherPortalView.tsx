import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Building2,
  Check,
  Cloud,
  Copy,
  Download,
  FileSpreadsheet,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Presentation,
  RefreshCw,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  SUBJECTS,
  computeSubjectStats,
  formatPct,
} from '../../data';
import { DEFAULT_SCHOOL } from '../../store/useAppStore';
import type { StudentRecord } from '../../types';
import { copyTextReliably } from '../../utils/clipboard';
import { exportStudentsToExcel } from '../../utils/excelExport';
import { exportElementToPdf, tintLogoTransparent } from '../../utils/pdfExport';
import { exportStudentsToPowerPoint } from '../../utils/pptExport';
import {
  computeSchoolRankings,
  getStudentOverallStats,
  type SchoolRanking,
} from '../../utils/schoolStats';
import { QrCodeBox } from '../QrCodeBox';
import { SchoolThankYouCertificate } from '../SchoolThankYouCertificate';

interface TeacherPortalViewProps {
  authenticated: boolean;
  allStudents: StudentRecord[];
  authUser: User | null;
  isAdminUser: boolean;
  cloudLoading: boolean;
  cloudError: string | null;
  onSignInGoogle: () => Promise<boolean>;
  onRefreshCloud: () => Promise<void>;
  onLogin: (pin: string) => boolean;
  onLogout: () => void;
  onDeleteStudent: (key: string) => void;
}

export function TeacherPortalView({
  authenticated,
  allStudents,
  authUser,
  isAdminUser,
  cloudLoading,
  cloudError,
  onSignInGoogle,
  onRefreshCloud,
  onLogin,
  onLogout,
  onDeleteStudent,
}: TeacherPortalViewProps) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [schoolCert, setSchoolCert] = useState<{ ranking: SchoolRanking; rank: number } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pptBusy, setPptBusy] = useState(false);
  const [whiteMoeUrl, setWhiteMoeUrl] = useState<string>('/moe-logo.png');
  const generalReportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    tintLogoTransparent('/moe-logo.png', '#FFFFFF').then((dataUrl) => {
      if (active && dataUrl) setWhiteMoeUrl(dataUrl);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    if (onLogin(pin)) {
      setErr('');
      setPin('');
    } else {
      setErr('رمز الدخول غير صحيح. الرمز الافتراضي هو 1234');
    }
  };

  const handleSavePpt = async () => {
    if (pptBusy) return;
    setPptBusy(true);
    await exportStudentsToPowerPoint(allStudents);
    setPptBusy(false);
  };

  const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyPlatformLink = async () => {
    if (!shareUrl) return;
    const ok = await copyTextReliably(shareUrl);
    if (ok) {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    }
  };

  const handleSaveGeneralPdf = async () => {
    if (!generalReportRef.current || pdfBusy) return;
    setPdfBusy(true);
    await exportElementToPdf(generalReportRef.current, {
      filename: `التقرير-العام-رحلة-نحو-الإتقان-${new Date().toISOString().slice(0, 10)}.pdf`,
      orientation: 'portrait',
    });
    setPdfBusy(false);
  };

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[var(--surface-alt)] flex items-center justify-center text-[var(--primary)]">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[var(--ink)]">دخول المعلمات</h2>
            <p className="text-xs text-[var(--muted)]">لوحة المتابعة وإصدار التقارير وملفات Excel وPDF</p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="t-pin" className="block text-sm font-bold text-[var(--ink)]">
              رمز الدخول
            </label>
            <input
              id="t-pin"
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="1234"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
            />
          </div>
          {err && <p className="text-xs font-bold text-[var(--danger)]">{err}</p>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 cursor-pointer"
          >
            دخول
          </button>
        </form>
      </div>
    );
  }

  const rows = allStudents.map((s) => ({
    student: s,
    stats: getStudentOverallStats(s),
    visits: s.visits ?? 1,
  }));
  const count = rows.length;
  const avgCompletion = count
    ? rows.reduce((a, r) => a + r.stats.completion, 0) / count
    : 0;
  const avgMastery = count ? rows.reduce((a, r) => a + r.stats.mastery, 0) / count : 0;
  const completedAll = rows.filter((r) => r.stats.completion >= 1).length;
  const topActive = [...rows].sort((a, b) => {
    if (b.visits !== a.visits) return b.visits - a.visits;
    return b.stats.correct - a.stats.correct;
  })[0];

  const schoolRankings = computeSchoolRankings(allStudents);
  const topSchool = schoolRankings[0];

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `أهلًا طالباتي المبدعات، هذه منصة رحلة نحو الإتقان (الثانوية الثامنة بالطائف):\n${shareUrl}`,
  )}`;

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--ink)]">لوحة المعلمة</h2>
          <p className="text-xs text-[var(--muted)]">
            الثانوية الثامنة بالطائف · إدارة بيانات الطالبات والتقارير
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportStudentsToExcel(allStudents)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold bg-[#1F7A4D] text-white hover:bg-[#17613C] transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            حفظ Excel
          </button>
          <button
            type="button"
            onClick={() => setShowReport(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            حفظ PDF
          </button>
          <button
            type="button"
            disabled={pptBusy}
            onClick={handleSavePpt}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold bg-[#B7472A] text-white hover:bg-[#993A21] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {pptBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Presentation className="w-4 h-4" />}
            {pptBusy ? 'جاري التجهيز...' : 'حفظ PowerPoint'}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold border border-[var(--danger)]/40 text-[var(--danger)] hover:bg-[var(--danger)]/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            خروج
          </button>
        </div>
      </div>

      {/* Cloud Sync Bar */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-bold text-[var(--muted)]">
          <Cloud className="w-4 h-4 text-[var(--primary)] shrink-0" />
          <span>
            {authUser
              ? isAdminUser
                ? `متصلة بحساب المشرفة (${authUser.email}) — جميع الطالبات والمدارس متزامنة سحابيًا.`
                : `متصلة بـ ${authUser.email ?? 'Google'} — تظهر إحصائيات الطالبات والمدارس العامة سحابيًا.`
              : 'سجّلي الدخول بحساب Google لعرض أسماء الطالبات وإحصائيات المدارس من جميع الأجهزة والمتصفحات.'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {authUser ? (
            <button
              type="button"
              disabled={cloudLoading}
              onClick={() => void onRefreshCloud()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink)] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${cloudLoading ? 'animate-spin' : ''}`} />
              تحديث السحابة
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void onSignInGoogle()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Cloud className="w-3.5 h-3.5" />
              الدخول بحساب Google
            </button>
          )}
        </div>
        {cloudError && <p className="w-full text-xs font-bold text-[var(--danger)]">{cloudError}</p>}
      </div>

      {/* Easy-Copy Platform Link Card */}
      {shareUrl && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col sm:flex-row items-center gap-5">
          <QrCodeBox value={shareUrl} size={132} />
          <div className="flex-1 w-full space-y-3 text-center sm:text-right">
            <div>
              <h3 className="text-base font-bold text-[var(--ink)]">مشاركة رابط المنصة بسهولة</h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                انسخي الرابط بضغطة واحدة أو أرسليه مباشرة لطالباتك عبر واتساب أو رمز QR.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-mono text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
              />
              <button
                type="button"
                onClick={handleCopyPlatformLink}
                className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  copiedUrl
                    ? 'bg-[var(--success)] text-white'
                    : 'bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90'
                }`}
              >
                {copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedUrl ? 'تم نسخ الرابط!' : 'نسخ الرابط'}
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-[#25D366] text-white hover:bg-[#1EB958] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                واتساب
              </a>
            </div>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--muted)]">الطالبات المسجلات</p>
          <p className="text-2xl font-extrabold text-[var(--primary)] mt-1">{count}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--muted)]">متوسط الإنجاز</p>
          <p className="text-2xl font-extrabold text-[var(--accent)] mt-1">{formatPct(avgCompletion)}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--muted)]">متوسط الإتقان</p>
          <p className="text-2xl font-extrabold text-[var(--success)] mt-1">{formatPct(avgMastery)}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--muted)]">أكملن الرحلة</p>
          <p className="text-2xl font-extrabold text-[var(--primary)] mt-1">{completedAll}</p>
        </div>
      </div>

      {/* Top Active Highlight */}
      {topActive && (
        <div className="rounded-2xl border border-[#D9A74A]/70 bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#FFEBB3] text-[#B8860B] flex items-center justify-center">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--muted)]">الأكثر دخولًا وتفاعلًا</p>
              <p className="text-base font-extrabold text-[var(--ink)]">{topActive.student.name}</p>
            </div>
          </div>
          <p className="text-sm font-bold text-[#B8860B] dark:text-[#FFD97D] tabular-nums">
            {topActive.visits} مرات دخول · إتقان {formatPct(topActive.stats.mastery)}
          </p>
        </div>
      )}

      {/* School Rankings Table */}
      {schoolRankings.length > 0 && (
        <div className="rounded-2xl border border-[#D9A74A]/70 bg-[var(--surface)] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#B8860B]" />
              <div>
                <h3 className="text-lg font-bold text-[var(--ink)]">ترتيب المدارس الأكثر دخولًا</h3>
                <p className="text-xs text-[var(--muted)]">
                  لتكريم المدرسة الأكثر تفاعلًا بشهادة شكر وتقدير
                </p>
              </div>
            </div>
            {topSchool && (
              <button
                type="button"
                onClick={() => setSchoolCert({ ranking: topSchool, rank: 1 })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[#B8860B] text-white hover:bg-[#9C6E08] cursor-pointer whitespace-nowrap"
              >
                <Trophy className="w-4 h-4" />
                شهادة شكر للأولى
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs text-[var(--muted)]">
                  <th className="py-2 text-right font-bold">المركز</th>
                  <th className="py-2 text-right font-bold">المدرسة</th>
                  <th className="py-2 text-right font-bold">الطالبات</th>
                  <th className="py-2 text-right font-bold">مرات الدخول</th>
                  <th className="py-2 text-right font-bold">متوسط الإتقان</th>
                  <th className="py-2 text-right font-bold">شهادة شكر</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {schoolRankings.map((sc, idx) => (
                  <tr key={sc.school}>
                    <td className="py-2.5 font-extrabold text-[var(--primary)]">
                      {idx === 0 ? '🏆 ١' : idx + 1}
                    </td>
                    <td className="py-2.5 font-bold">{sc.school}</td>
                    <td className="py-2.5">{sc.studentsCount}</td>
                    <td className="py-2.5 font-bold text-[#B8860B] dark:text-[#FFD97D]">{sc.totalVisits}</td>
                    <td className="py-2.5 text-[var(--success)] font-bold">{formatPct(sc.avgMastery)}</td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() => setSchoolCert({ ranking: sc, rank: idx + 1 })}
                        className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        إصدار
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Question Bank Breakdown */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h3 className="text-lg font-bold text-[var(--ink)]">بنك الأسئلة حسب المادة</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs text-[var(--muted)]">
                <th className="py-2.5 text-right font-bold">المادة</th>
                <th className="py-2.5 text-right font-bold">عدد المراحل</th>
                <th className="py-2.5 text-right font-bold">عدد الأسئلة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {SUBJECTS.map((s) => {
                const st = computeSubjectStats(s.id, {});
                return (
                  <tr key={s.id}>
                    <td className="py-2.5 font-bold">{s.name}</td>
                    <td className="py-2.5">{st.skills.length}</td>
                    <td className="py-2.5">{st.total}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Students Table */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h3 className="text-lg font-bold text-[var(--ink)]">سجل الطالبات</h3>
        {rows.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">لا توجد طالبات مسجلات في هذا المتصفح بعد.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs text-[var(--muted)]">
                  <th className="py-2.5 text-right font-bold">#</th>
                  <th className="py-2.5 text-right font-bold">الاسم</th>
                  <th className="py-2.5 text-right font-bold">المدرسة</th>
                  <th className="py-2.5 text-right font-bold">الصف والفصل</th>
                  <th className="py-2.5 text-right font-bold">مرات الدخول</th>
                  <th className="py-2.5 text-right font-bold">الإنجاز</th>
                  <th className="py-2.5 text-right font-bold">الإتقان</th>
                  <th className="py-2.5 text-right font-bold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {rows.map(({ student, stats, visits }, idx) => (
                  <tr key={student.key}>
                    <td className="py-2.5">{idx + 1}</td>
                    <td className="py-2.5 font-bold">{student.name}</td>
                    <td className="py-2.5 text-[var(--muted)]">{student.school ?? DEFAULT_SCHOOL}</td>
                    <td className="py-2.5 text-[var(--muted)]">
                      {student.grade} · {student.cls}
                    </td>
                    <td className="py-2.5">{visits}</td>
                    <td className="py-2.5">{formatPct(stats.completion)}</td>
                    <td className="py-2.5 font-bold text-[var(--success)]">
                      {formatPct(stats.mastery)}
                    </td>
                    <td className="py-2.5">
                      {!student.docId ||
                      isAdminUser ||
                      (authUser && student.ownerId === authUser.uid) ? (
                        <button
                          type="button"
                          onClick={() => onDeleteStudent(student.key)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[var(--danger)] hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          حذف
                        </button>
                      ) : (
                        <span className="text-xs text-[var(--muted)]">عرض فقط</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* General Report Overlay (Direct PDF + Excel) */}
      {showReport && (
        <div className="fixed inset-0 z-50 bg-[var(--bg)] overflow-auto p-4 sm:p-8">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 no-print">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportStudentsToExcel(allStudents)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[#1F7A4D] text-white hover:bg-[#17613C] transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  Excel
                </button>
                <button
                  type="button"
                  disabled={pdfBusy}
                  onClick={handleSaveGeneralPdf}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[#4A1942] text-white cursor-pointer disabled:opacity-60"
                >
                  {pdfBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  {pdfBusy ? 'جاري التجهيز...' : 'PDF'}
                </button>
                <button
                  type="button"
                  disabled={pptBusy}
                  onClick={handleSavePpt}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[#B7472A] text-white hover:bg-[#993A21] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {pptBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Presentation className="w-4 h-4" />}
                  {pptBusy ? 'جاري التجهيز...' : 'PowerPoint'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowReport(false)}
                className="p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              ref={generalReportRef}
              className="bg-white text-[#240C20] border-2 border-[#D4789B] rounded-2xl overflow-hidden"
            >
              {/* Branded Visual Identity Header Band */}
              <div
                className="relative px-6 sm:px-8 pt-5 pb-9 text-white border-b-[3px] border-[#D9A74A]"
                style={{ backgroundColor: '#4A1942' }}
              >
                <div className="grid grid-cols-3 items-center gap-3">
                  <div className="text-[11px] sm:text-xs font-bold leading-relaxed space-y-0.5 text-right">
                    <p>المملكة العربية السعودية</p>
                    <p>وزارة التعليم</p>
                    <p>الثانوية الثامنة بالطائف</p>
                  </div>
                  <div className="flex justify-center">
                    <img
                      src={whiteMoeUrl}
                      alt="شعار وزارة التعليم"
                      className="h-14 sm:h-16 w-auto max-w-[130px] object-contain"
                    />
                  </div>
                  <div className="text-[11px] sm:text-xs font-bold leading-relaxed space-y-0.5 text-left tabular-nums">
                    <p className="text-[#FFD97D]">منصة رحلة نحو الإتقان</p>
                    <p>{new Date().toLocaleDateString('ar-SA')}</p>
                  </div>
                </div>
                <div className="absolute inset-x-0 -bottom-5 flex justify-center px-4">
                  <div
                    className="rounded-xl px-7 sm:px-9 py-2 shadow-md text-center border border-[#D9A74A]/70"
                    style={{ backgroundColor: '#34102F' }}
                  >
                    <h2 className="font-calligraphy text-lg sm:text-2xl font-extrabold text-[#FFE494]">
                      التقرير العام — رحلة نحو الإتقان
                    </h2>
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8 pt-10 space-y-5">
                <p className="text-center text-xs font-bold text-[#5B3852]">
                  إعداد وتصميم: أ. ماجده الزهراني · مديرة المدرسة: أ. ريم المالكي
                </p>

              {topActive && (
                <div className="rounded-xl border-2 border-[#D9A74A] bg-[#FFF9EB] p-4 flex items-center justify-center gap-3 text-center">
                  <Trophy className="w-8 h-8 text-[#B8860B] shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-[#9C6E08]">بطلة لوحة الشرف والأكثر دخولًا</p>
                    <p className="text-lg font-extrabold text-[#4A1942]">
                      {topActive.student.name} ({topActive.visits} مرات دخول · إتقان {formatPct(topActive.stats.mastery)})
                    </p>
                  </div>
                </div>
              )}

              {topSchool && (
                <div className="rounded-xl border border-[#D9A74A] bg-[#FBF3F7] p-3.5 flex items-center justify-center gap-2.5 text-center">
                  <Building2 className="w-5 h-5 text-[#B8860B] shrink-0" />
                  <p className="text-sm font-bold text-[#4A1942]">
                    المدرسة الأكثر دخولًا: <span className="font-extrabold">{topSchool.school}</span> ({topSchool.totalVisits} مرات دخول · {topSchool.studentsCount} طالبة)
                  </p>
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-3 tabular-nums">
                <div className="rounded-xl bg-[#F5E2EC] px-4 py-2 text-sm font-bold">
                  الطالبات الداخلات: {count}
                </div>
                <div className="rounded-xl bg-[#F5E2EC] px-4 py-2 text-sm font-bold">
                  متوسط الإنجاز: {formatPct(avgCompletion)}
                </div>
                <div className="rounded-xl bg-[#F5E2EC] px-4 py-2 text-sm font-bold">
                  متوسط الإتقان: {formatPct(avgMastery)}
                </div>
                <div className="rounded-xl bg-[#F5E2EC] px-4 py-2 text-sm font-bold">
                  أكملن الرحلة: {completedAll}
                </div>
              </div>

              <table className="w-full text-sm border-collapse tabular-nums">
                <thead>
                  <tr className="bg-[#4A1942] text-white">
                    <th className="p-2 border border-[#DFBFD0]">#</th>
                    <th className="p-2 border border-[#DFBFD0]">اسم الطالبة</th>
                    <th className="p-2 border border-[#DFBFD0]">المدرسة</th>
                    <th className="p-2 border border-[#DFBFD0]">الصف</th>
                    <th className="p-2 border border-[#DFBFD0]">الفصل</th>
                    <th className="p-2 border border-[#DFBFD0]">مرات الدخول</th>
                    <th className="p-2 border border-[#DFBFD0]">نسبة الإنجاز</th>
                    <th className="p-2 border border-[#DFBFD0]">الإتقان</th>
                    <th className="p-2 border border-[#DFBFD0]">أكملت</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-4 text-center border border-[#DFBFD0] text-[#5B3852]">
                        لا توجد بيانات طالبات مسجلة بعد.
                      </td>
                    </tr>
                  ) : (
                    rows
                      .sort((a, b) => b.stats.completion - a.stats.completion)
                      .map(({ student, stats, visits }, idx) => (
                        <tr key={student.key} className="text-center">
                          <td className="p-2 border border-[#DFBFD0]">{idx + 1}</td>
                          <td className="p-2 border border-[#DFBFD0] font-bold">{student.name}</td>
                          <td className="p-2 border border-[#DFBFD0]">{student.school ?? DEFAULT_SCHOOL}</td>
                          <td className="p-2 border border-[#DFBFD0]">{student.grade}</td>
                          <td className="p-2 border border-[#DFBFD0]">{student.cls}</td>
                          <td className="p-2 border border-[#DFBFD0]">{visits}</td>
                          <td className="p-2 border border-[#DFBFD0]">{formatPct(stats.completion)}</td>
                          <td className="p-2 border border-[#DFBFD0]">{formatPct(stats.mastery)}</td>
                          <td className="p-2 border border-[#DFBFD0]">
                            {stats.completion >= 1 ? 'نعم' : '—'}
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* School Thank-You Certificate Modal */}
      {schoolCert && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-4xl space-y-3">
            <div className="flex justify-end no-print">
              <button
                type="button"
                onClick={() => setSchoolCert(null)}
                className="p-2 rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <SchoolThankYouCertificate ranking={schoolCert.ranking} rankPosition={schoolCert.rank} />
          </div>
        </div>
      )}
    </div>
  );
}
