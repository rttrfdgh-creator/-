import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  Loader2,
  Palette,
  QrCode,
  RotateCcw,
  Trash2,
  Trophy,
  Upload,
  User,
} from 'lucide-react';
import { QrCodeBox } from '../QrCodeBox';
import {
  PASS_THRESHOLD,
  QUESTIONS,
  SUBJECTS,
  computeOverallStats,
  computeSubjectStats,
  formatPct,
} from '../../data';
import { DEFAULT_SCHOOL } from '../../store/useAppStore';
import type { StudentRecord } from '../../types';
import {
  exportSingleStudentToExcel,
  exportStudentsToExcel,
} from '../../utils/excelExport';
import { exportElementToPdf, tintLogoTransparent } from '../../utils/pdfExport';
import { computeSchoolRankings, getStudentOverallStats } from '../../utils/schoolStats';

interface FinalReportViewProps {
  student: StudentRecord | null;
  allStudents: StudentRecord[];
}

interface OfficialReportFields {
  regionLine: string;
  schoolLine: string;
  academicYear: string;
  semesterLine: string;
  reportTitle: string;
  targetValue: string;
  targetGroup: string;
  location: string;
  executionDate: string;
  targetCount: string;
  participantsCount: string;
  preScore: string;
  postScore: string;
  intro: string;
  goals: string;
  actions: string;
  results: string;
  challenges: string;
  sigRightRole: string;
  sigRightName: string;
  sigCenterRole: string;
  sigCenterName: string;
  sigLeftRole: string;
  sigLeftName: string;
  footerLabel: string;
  evidenceLink: string;
  evidenceLinkLabel: string;
}

const REPORT_STORAGE_KEY = 'jm2_official_report';
const EVIDENCE_STORAGE_KEY = 'jm2_report_evidence';
const LOGOS_STORAGE_KEY = 'jm2_report_logos';

type MoeLogoColor = 'white' | 'black' | 'original';

interface ReportLogos {
  moeLogo: string | null;
  schoolLogo: string | null;
  moeLogoColor: MoeLogoColor;
}

function readReportLogos(): ReportLogos {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOGOS_STORAGE_KEY) || 'null');
    if (parsed && typeof parsed === 'object') {
      const color: MoeLogoColor =
        parsed.moeLogoColor === 'black' || parsed.moeLogoColor === 'original'
          ? parsed.moeLogoColor
          : 'white';
      return {
        moeLogo: typeof parsed.moeLogo === 'string' ? parsed.moeLogo : null,
        schoolLogo: typeof parsed.schoolLogo === 'string' ? parsed.schoolLogo : null,
        moeLogoColor: color,
      };
    }
  } catch {
    // ignore
  }
  return { moeLogo: null, schoolLogo: null, moeLogoColor: 'white' };
}

function writeReportLogos(logos: ReportLogos) {
  try {
    localStorage.setItem(LOGOS_STORAGE_KEY, JSON.stringify(logos));
  } catch {
    // ignore quota error
  }
}

function readEvidence(): [string | null, string | null] {
  try {
    const parsed = JSON.parse(localStorage.getItem(EVIDENCE_STORAGE_KEY) || 'null');
    if (Array.isArray(parsed)) {
      return [
        typeof parsed[0] === 'string' ? parsed[0] : null,
        typeof parsed[1] === 'string' ? parsed[1] : null,
      ];
    }
  } catch {
    // ignore
  }
  return [null, null];
}

function writeEvidence(items: [string | null, string | null]) {
  try {
    localStorage.setItem(EVIDENCE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota error
  }
}

function readCustomReport(): Partial<OfficialReportFields> {
  try {
    const parsed = JSON.parse(localStorage.getItem(REPORT_STORAGE_KEY) || 'null');
    return parsed && typeof parsed === 'object' ? (parsed as Partial<OfficialReportFields>) : {};
  } catch {
    return {};
  }
}

function writeCustomReport(fields: OfficialReportFields) {
  try {
    localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(fields));
  } catch {
    // ignore
  }
}

function computePrePostAverages(students: StudentRecord[]) {
  const preVals: number[] = [];
  const postVals: number[] = [];
  for (const s of students) {
    Object.values(s.pr ?? {}).forEach((v) => {
      if (typeof v === 'number' && Number.isFinite(v)) preVals.push(v);
    });
    Object.values(s.po ?? {}).forEach((v) => {
      if (typeof v === 'number' && Number.isFinite(v)) postVals.push(v);
    });
  }
  const avg = (arr: number[]) =>
    arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null;
  return { preAvg: avg(preVals), postAvg: avg(postVals) };
}

function FloatingBox({
  label,
  borderColor,
  labelColor,
  children,
}: {
  label: string;
  borderColor: string;
  labelColor: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="relative rounded-lg border px-3.5 pt-3.5 pb-2.5 bg-white"
      style={{ borderColor }}
    >
      <span
        className="absolute -top-2.5 right-3 bg-white px-1.5 text-[11px] font-bold leading-none"
        style={{ color: labelColor }}
      >
        {label}
      </span>
      {children}
    </div>
  );
}

export function FinalReportView({ student, allStudents }: FinalReportViewProps) {
  const officialRef = useRef<HTMLElement | null>(null);
  const studentRef = useRef<HTMLElement | null>(null);
  const ev1InputRef = useRef<HTMLInputElement | null>(null);
  const ev2InputRef = useRef<HTMLInputElement | null>(null);
  const moeLogoInputRef = useRef<HTMLInputElement | null>(null);
  const schoolLogoInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<'official' | 'student'>('official');
  const [theme, setTheme] = useState<'ministry' | 'platform'>('ministry');
  const [editing, setEditing] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [evidence, setEvidence] = useState<[string | null, string | null]>(() =>
    readEvidence(),
  );
  const [logos, setLogos] = useState<ReportLogos>(() => readReportLogos());
  const [renderedMoeUrl, setRenderedMoeUrl] = useState<string>('/moe-logo.png');

  useEffect(() => {
    let active = true;
    const baseSrc = logos.moeLogo ?? '/moe-logo.png';
    if (logos.moeLogoColor === 'original') {
      setRenderedMoeUrl(baseSrc);
      return;
    }
    const tintHex = logos.moeLogoColor === 'black' ? '#000000' : '#FFFFFF';
    tintLogoTransparent(baseSrc, tintHex).then((dataUrl) => {
      if (active) setRenderedMoeUrl(dataUrl ?? baseSrc);
    });
    return () => {
      active = false;
    };
  }, [logos.moeLogo, logos.moeLogoColor]);

  // Live metrics from platform state
  const liveStats = useMemo(() => {
    const totalStudents = allStudents.length;
    const totalVisits = allStudents.reduce((acc, s) => acc + (s.visits ?? 1), 0);
    const avgMastery =
      totalStudents > 0
        ? Math.round(
            (allStudents.reduce((acc, s) => acc + getStudentOverallStats(s).mastery, 0) /
              totalStudents) *
              100,
          )
        : 0;
    const { preAvg, postAvg } = computePrePostAverages(allStudents);
    const schoolRankings = computeSchoolRankings(allStudents);
    const topSchool = schoolRankings[0];
    const ranked = [...allStudents]
      .map((s) => ({ s, stats: getStudentOverallStats(s), visits: s.visits ?? 1 }))
      .sort((a, b) => {
        if (b.visits !== a.visits) return b.visits - a.visits;
        return b.stats.correct - a.stats.correct;
      });
    const topActive = ranked[0];
    return {
      totalStudents,
      totalVisits,
      avgMastery,
      preAvg,
      postAvg,
      topSchool,
      topActive,
      ranked,
    };
  }, [allStudents]);

  const defaultFields: OfficialReportFields = useMemo(() => {
    const today = new Date().toLocaleDateString('ar-SA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const prePct = liveStats.preAvg ?? 59;
    const postPct = liveStats.postAvg ?? (liveStats.avgMastery > 0 ? liveStats.avgMastery : 82);
    const resultLines = [
      `مشاركة ${liveStats.totalStudents || 0} طالبة مسجلة بإجمالي ${liveStats.totalVisits || 0} مرات دخول على المنصة.`,
      liveStats.topSchool
        ? `تصدّر مدرسة «${liveStats.topSchool.school}» قائمة التفاعل (${liveStats.topSchool.totalVisits} دخول).`
        : `تفعيل لوحة الشرف وتكريم المدرسة الأكثر دخولًا بشهادة شكر وتقدير.`,
      liveStats.topActive
        ? `تتويج الطالبة «${liveStats.topActive.s.name}» بلقب نجمة المنصة (${liveStats.topActive.visits} مرات دخول).`
        : `إتاحة الأوسمة التشجيعية الرقمية لتحفيز الطالبات على الاستمرارية.`,
      `ارتفاع متوسط مؤشر الإتقان العلمي من ${prePct}٪ إلى ${postPct}٪ عبر بنك يضم ${QUESTIONS.length} سؤالًا.`,
    ];

    return {
      regionLine: 'الإدارة العامة للتعليم بمحافظة الطائف',
      schoolLine: 'الثانوية الثامنة بالطائف',
      academicYear: 'العام الدراسي ١٤٤٨هـ',
      semesterLine: 'الفصل الدراسي الأول',
      reportTitle: 'تقرير تنفيذ مبادرة رحلة نحو الإتقان',
      targetValue: 'إتقان العلوم والتحصيلي',
      targetGroup: 'طالبات المرحلة الثانوية',
      location: 'الثانوية الثامنة بالطائف (منصة رقمية)',
      executionDate: today,
      targetCount: String(liveStats.totalStudents > 0 ? liveStats.totalStudents : 150),
      participantsCount: String(liveStats.totalVisits > 0 ? liveStats.totalVisits : 0),
      preScore: `${prePct}٪`,
      postScore: `${postPct}٪`,
      intro:
        'تُعد مبادرة «رحلة نحو الإتقان» منصة تعليمية تفاعلية متكاملة تستهدف رفع مستوى التحصيل والإتقان العلمي في مواد الكيمياء والفيزياء والأحياء وعلم البيئة. تجمع المنصة بين التدريبات المتدرجة ذات التغذية الراجعة الفورية، وحقيبة التحصيلي، والمختبر الافتراضي، والمجسمات ثلاثية الأبعاد، ولوحة الشرف التحفيزية مع قياس الأثر قبل التنفيذ وبعده.',
      goals: [
        '١. رفع مستوى إتقان الطالبات لمهارات العلوم الأساسية والتحصيلي.',
        '٢. توفير بيئة تعلم رقمية تفاعلية تشمل مختبرات افتراضية ومجسمات 3D.',
        '٣. تعزيز التنافس الإيجابي بين الطالبات والمدارس عبر لوحة الشرف والأوسمة.',
        '٤. قياس الأثر التعليمي بدقة من خلال الاختبارات القبلية والبعدية.',
        '٥. توثيق المنجزات وإصدار شهادات الإتقان والشكر تلقائيًا.',
      ].join('\n'),
      actions: [
        '١. بناء بنك أسئلة شامل يضم ٧٦٥ سؤالًا مع شروحات تعليمية فورية.',
        '٢. تصميم حقيبة تحصيلي وبطاقات استذكار وملخصات شاملة لجميع المواد.',
        '٣. تفعيل المختبر الافتراضي والجدول الدوري الهولوجرامي ومختبر 3D.',
        '٤. ربط المنصة بحفظ سحابي لتوثيق أسماء الطالبات وترتيب المدارس المشاركة.',
        '٥. متابعة التقارير الدورية عبر Excel وPDF وPowerPoint وتكريم المتميزات.',
      ].join('\n'),
      results: resultLines.map((line, i) => `${['١', '٢', '٣', '٤'][i] ?? i + 1}. ${line}`).join('\n'),
      challenges: [
        '١. تفاوت دخول الطالبات بين الأجهزة: تم تفعيل الحفظ السحابي لمزامنة التقدم.',
        '٢. الحاجة لتحفيز المستمرات: تمت إضافة وسام نجمة المنصة والأوسمة التشجيعية.',
        '٣. توثيق المبادرات المدرسية: تم توفير نموذج التقرير الختامي الرسمي القابل للحفظ PDF.',
      ].join('\n'),
      sigRightRole: 'إعداد وتصميم المنصة',
      sigRightName: 'أ. ماجدة الزهراني',
      sigCenterRole: 'المعلمات المشاركات',
      sigCenterName: 'فريق العلوم (الأحياء · الكيمياء · الفيزياء)',
      sigLeftRole: 'مديرة المدرسة',
      sigLeftName: 'أ. ريم المالكي',
      footerLabel: 'منصة رحلة نحو الإتقان · الثانوية الثامنة بالطائف',
      evidenceLink: '',
      evidenceLinkLabel: 'امسحي الباركود للاطلاع على الشواهد والمنجزات',
    };
  }, [liveStats]);

  const [savedOverrides, setSavedOverrides] = useState<Partial<OfficialReportFields>>(() =>
    readCustomReport(),
  );

  const fields: OfficialReportFields = useMemo(
    () => ({
      ...defaultFields,
      ...savedOverrides,
      // Always keep numeric KPIs live unless user explicitly edited them
      targetCount: savedOverrides.targetCount ?? defaultFields.targetCount,
      participantsCount: savedOverrides.participantsCount ?? defaultFields.participantsCount,
      preScore: savedOverrides.preScore ?? defaultFields.preScore,
      postScore: savedOverrides.postScore ?? defaultFields.postScore,
    }),
    [defaultFields, savedOverrides],
  );

  const updateField = (key: keyof OfficialReportFields, val: string) => {
    const next = { ...savedOverrides, [key]: val };
    setSavedOverrides(next);
    writeCustomReport({ ...defaultFields, ...next });
  };

  const resetToLive = () => {
    setSavedOverrides({});
    try {
      localStorage.removeItem(REPORT_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleEvidenceUpload = (index: 0 | 1, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (!result) return;
      const next: [string | null, string | null] = [...evidence] as [string | null, string | null];
      next[index] = result;
      setEvidence(next);
      writeEvidence(next);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveEvidence = (index: 0 | 1) => {
    const next: [string | null, string | null] = [...evidence] as [string | null, string | null];
    next[index] = null;
    setEvidence(next);
    writeEvidence(next);
  };

  const handleLogoUpload = (kind: 'moeLogo' | 'schoolLogo', e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (!result) return;
      const next: ReportLogos = { ...logos, [kind]: result };
      setLogos(next);
      writeReportLogos(next);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveLogo = (kind: 'moeLogo' | 'schoolLogo') => {
    const next: ReportLogos = { ...logos, [kind]: null };
    setLogos(next);
    writeReportLogos(next);
  };

  const handleMoeColorChange = (color: MoeLogoColor) => {
    const next: ReportLogos = { ...logos, moeLogoColor: color };
    setLogos(next);
    writeReportLogos(next);
  };

  const handleSaveOfficialPdf = async () => {
    if (!officialRef.current || pdfBusy) return;
    setEditing(false);
    setPdfBusy(true);
    // Guarantee the tinted transparent MOE logo data URL is ready before PDF capture
    if (logos.moeLogoColor !== 'original' && !renderedMoeUrl.startsWith('data:')) {
      const baseSrc = logos.moeLogo ?? '/moe-logo.png';
      const tintHex = logos.moeLogoColor === 'black' ? '#000000' : '#FFFFFF';
      const tinted = await tintLogoTransparent(baseSrc, tintHex);
      if (tinted) setRenderedMoeUrl(tinted);
    }
    await new Promise((r) => setTimeout(r, 120));
    await exportElementToPdf(officialRef.current, {
      filename: `التقرير-الختامي-رحلة-نحو-الإتقان-${new Date().toISOString().slice(0, 10)}.pdf`,
      orientation: 'portrait',
      marginMm: 6,
    });
    setPdfBusy(false);
  };

  const handleSaveStudentPdf = async () => {
    if (!studentRef.current || !student || pdfBusy) return;
    setPdfBusy(true);
    const safeName = student.name.replace(/[\\/:*?"<>|]/g, '').trim() || 'طالبة';
    await exportElementToPdf(studentRef.current, {
      filename: `التقرير-الختامي-${safeName}.pdf`,
      orientation: 'portrait',
    });
    setPdfBusy(false);
  };

  const palette =
    theme === 'ministry'
      ? {
          headerBg: '#134857',
          titleBg: '#0E3A46',
          border: '#7CA3AD',
          label: '#134857',
          placeholderBg: '#F4F9FA',
          iconColor: '#3E8E9E',
          footerBg: '#134857',
        }
      : {
          headerBg: '#4A1942',
          titleBg: '#361130',
          border: '#C996B2',
          label: '#4A1942',
          placeholderBg: '#FBF3F7',
          iconColor: '#9C3862',
          footerBg: '#4A1942',
        };

  const renderLines = (text: string) => (
    <div className="space-y-1 text-xs sm:text-[13px] text-[#1D2D32] leading-[1.7] whitespace-pre-line">
      {text}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Mode & Actions Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('official')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
              mode === 'official'
                ? 'bg-[#134857] text-white'
                : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)]'
            }`}
          >
            <FileText className="w-4 h-4" />
            التقرير الختامي الرسمي
          </button>
          <button
            type="button"
            onClick={() => setMode('student')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
              mode === 'student'
                ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
                : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)]'
            }`}
          >
            <User className="w-4 h-4" />
            تقرير الطالبة الفردي
          </button>
        </div>

        {mode === 'official' ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'ministry' ? 'platform' : 'ministry'))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-alt)] cursor-pointer"
            >
              <Palette className="w-4 h-4" />
              {theme === 'ministry' ? 'هوية المنصة' : 'نموذج الوزارة'}
            </button>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                editing
                  ? 'bg-[#B8860B] border-[#B8860B] text-white'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-alt)]'
              }`}
            >
              <Edit3 className="w-4 h-4" />
              {editing ? 'تم التعديل' : 'تعديل النصوص'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={resetToLive}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-bold border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                استعادة التلقائي
              </button>
            )}
            <button
              type="button"
              onClick={() => exportStudentsToExcel(allStudents)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold bg-[#1F7A4D] text-white hover:bg-[#17613C] transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel
            </button>
            <button
              type="button"
              disabled={pdfBusy}
              onClick={handleSaveOfficialPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
              style={{ backgroundColor: palette.headerBg }}
            >
              {pdfBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {pdfBusy ? 'جاري التجهيز...' : 'حفظ كـ PDF'}
            </button>
          </div>
        ) : (
          student && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => exportSingleStudentToExcel(student)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[#1F7A4D] text-white hover:bg-[#17613C] transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                حفظ Excel
              </button>
              <button
                type="button"
                disabled={pdfBusy}
                onClick={handleSaveStudentPdf}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {pdfBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {pdfBusy ? 'جاري التجهيز...' : 'حفظ كـ PDF'}
              </button>
            </div>
          )
        )}
      </div>

      {/* Mode 1: Official MOE-Style Initiative Report (matches attached template) */}
      {mode === 'official' && (
        <>
          {/* Quick Manual Fill Panel (Hidden in PDF) */}
          <div className="no-print mx-auto max-w-4xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[var(--ink)] inline-flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[var(--primary)]" />
                بيانات التسليم وباركود الشواهد (تعبئة يدوية سريعة)
              </h3>
              <span className="text-[11px] text-[var(--muted)]">
                تُحدّث داخل التقرير فورًا وتُحفظ تلقائيًا، ولا تظهر مربعات الإدخال عند الحفظ كـ PDF
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-[var(--ink)] block">اسم المعلمة (مُسلّمة التقرير)</span>
                <input
                  type="text"
                  value={fields.sigRightName}
                  onChange={(e) => updateField('sigRightName', e.target.value)}
                  placeholder="مثال: أ. ماجدة الزهراني"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--ink)] block">اسم مديرة المدرسة (المُستلِمة)</span>
                <input
                  type="text"
                  value={fields.sigLeftName}
                  onChange={(e) => updateField('sigLeftName', e.target.value)}
                  placeholder="مثال: أ. ريم المالكي"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--ink)] block">اسم المدرسة</span>
                <input
                  type="text"
                  value={fields.schoolLine}
                  onChange={(e) => updateField('schoolLine', e.target.value)}
                  placeholder="الثانوية الثامنة بالطائف"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--ink)] block">الإدارة التعليمية</span>
                <input
                  type="text"
                  value={fields.regionLine}
                  onChange={(e) => updateField('regionLine', e.target.value)}
                  placeholder="الإدارة العامة للتعليم بالطائف"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1 border-t border-[var(--border)]/60">
              <label className="sm:col-span-2 space-y-1">
                <span className="font-bold text-[var(--ink)] block">
                  رابط الشاهد (يولّد باركود QR تلقائيًا داخل خانة الشواهد)
                </span>
                <input
                  type="url"
                  dir="ltr"
                  value={fields.evidenceLink}
                  onChange={(e) => updateField('evidenceLink', e.target.value)}
                  placeholder="https://drive.google.com/... أو رابط يوتيوب أو المنصة"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--ink)] block">وصف أسفل الباركود</span>
                <input
                  type="text"
                  value={fields.evidenceLinkLabel}
                  onChange={(e) => updateField('evidenceLinkLabel', e.target.value)}
                  placeholder="امسحي الباركود للاطلاع على الشواهد"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
                />
              </label>
            </div>

            {/* Logo Upload Fields: MOE Logo & School Logo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-[var(--border)]/60">
              <input
                ref={moeLogoInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleLogoUpload('moeLogo', e)}
                className="hidden"
              />
              <input
                ref={schoolLogoInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleLogoUpload('schoolLogo', e)}
                className="hidden"
              />

              {/* Field 1: Ministry of Education Logo (transparent + White / Black / Original toggle) */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 flex items-center gap-3">
                <div
                  className="w-16 h-12 rounded-lg flex items-center justify-center shrink-0 p-1.5 overflow-hidden border border-black/10"
                  style={{
                    backgroundColor:
                      logos.moeLogoColor === 'white' ? palette.headerBg : '#FFFFFF',
                  }}
                >
                  <img
                    src={renderedMoeUrl}
                    alt="معاينة شعار وزارة التعليم"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="font-bold text-[var(--ink)]">شعار وزارة التعليم (شفاف وجاهز)</p>
                  </div>

                  {/* Color Switcher: White / Black / Original */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'white', label: 'أبيض', dot: 'bg-white border border-gray-400' },
                        { id: 'black', label: 'أسود', dot: 'bg-black' },
                        { id: 'original', label: 'الأصلي', dot: 'bg-[#1E8E7E]' },
                      ] as const
                    ).map((opt) => {
                      const active = logos.moeLogoColor === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleMoeColorChange(opt.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer transition-colors ${
                            active
                              ? 'bg-[var(--primary)] text-[var(--primary-ink)] border-[var(--primary)]'
                              : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--border)] hover:bg-[var(--surface-alt)]'
                          }`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${opt.dot}`} />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => moeLogoInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)] hover:bg-[var(--surface-alt)] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {logos.moeLogo ? 'تغيير الشعار' : 'رفع شعار آخر'}
                    </button>
                    {logos.moeLogo && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLogo('moeLogo')}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        الافتراضي
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Field 2: School Logo */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 flex items-center gap-3">
                <div className="w-16 h-12 rounded-lg bg-white border border-[var(--border)] flex items-center justify-center shrink-0 p-1 overflow-hidden">
                  {logos.schoolLogo ? (
                    <img
                      src={logos.schoolLogo}
                      alt="معاينة شعار المدرسة"
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <ImagePlus className="w-5 h-5 text-[var(--muted)]" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="font-bold text-[var(--ink)]">شعار المدرسة (اختياري)</p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => schoolLogoInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)] hover:bg-[var(--surface-alt)] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {logos.schoolLogo ? 'تغيير الشعار' : 'رفع شعار المدرسة'}
                    </button>
                    {logos.schoolLogo && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLogo('schoolLogo')}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold bg-[var(--surface)] border border-[var(--border)] text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        إزالة
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <article
            ref={officialRef}
            className="print-surface mx-auto max-w-4xl bg-white text-[#1D2D32] rounded-xl overflow-hidden shadow-lg border border-black/10"
          >
          {/* Official Header Band */}
          <header
            className="relative px-6 sm:px-9 pt-6 pb-10 text-white border-b-[3px]"
            style={{ backgroundColor: palette.headerBg, borderBottomColor: '#D9A74A' }}
          >
            <div className="grid grid-cols-3 items-center gap-3 text-center sm:text-right">
              {/* Right Official Text */}
              <div className="text-[11px] sm:text-xs font-bold leading-relaxed space-y-0.5 text-right">
                <p>المملكة العربية السعودية</p>
                <p>وزارة التعليم</p>
                <p>{fields.regionLine}</p>
                <p>{fields.schoolLine}</p>
              </div>

              {/* Center Logos (transparent MOE logo in White/Black/Original + optional School logo, NO CSS filter) */}
              <div className="flex items-center justify-center gap-3">
                <img
                  src={renderedMoeUrl}
                  alt="شعار وزارة التعليم"
                  className="h-14 sm:h-16 w-auto max-w-[130px] object-contain"
                />
                {logos.schoolLogo && (
                  <>
                    <span className="h-10 w-px bg-white/30 shrink-0" />
                    <div className="bg-white/95 rounded-lg p-1.5 h-14 sm:h-16 flex items-center justify-center shrink-0">
                      <img
                        src={logos.schoolLogo}
                        alt="شعار المدرسة"
                        className="h-full w-auto max-w-[90px] object-contain"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Left Academic Year */}
              <div className="text-[11px] sm:text-xs font-bold leading-relaxed space-y-0.5 text-left">
                <p>{fields.academicYear}</p>
                <p>{fields.semesterLine}</p>
              </div>
            </div>

            {/* Overlapping Title Banner */}
            <div className="absolute inset-x-0 -bottom-5 flex justify-center px-4">
              <div
                className="rounded-xl px-7 sm:px-10 py-2.5 shadow-md text-center"
                style={{ backgroundColor: palette.titleBg }}
              >
                {editing ? (
                  <input
                    type="text"
                    value={fields.reportTitle}
                    onChange={(e) => updateField('reportTitle', e.target.value)}
                    className="bg-white/15 text-white text-center rounded px-2 py-0.5 text-sm sm:text-base font-extrabold outline-none min-w-[240px]"
                  />
                ) : (
                  <h2 className="text-sm sm:text-lg font-extrabold text-white tracking-wide">
                    {fields.reportTitle}
                  </h2>
                )}
              </div>
            </div>
          </header>

          {/* Main Form Body */}
          <div className="px-5 sm:px-8 pt-10 pb-6 space-y-4">
            {/* Row 1: 4 Meta Boxes */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <FloatingBox
                label="المجال المستهدف"
                borderColor={palette.border}
                labelColor={palette.label}
              >
                {editing ? (
                  <input
                    type="text"
                    value={fields.targetValue}
                    onChange={(e) => updateField('targetValue', e.target.value)}
                    className="w-full text-center text-xs font-bold border-b border-dashed outline-none"
                  />
                ) : (
                  <p className="text-xs sm:text-sm font-bold">{fields.targetValue}</p>
                )}
              </FloatingBox>

              <FloatingBox
                label="الفئة المستهدفة"
                borderColor={palette.border}
                labelColor={palette.label}
              >
                {editing ? (
                  <input
                    type="text"
                    value={fields.targetGroup}
                    onChange={(e) => updateField('targetGroup', e.target.value)}
                    className="w-full text-center text-xs font-bold border-b border-dashed outline-none"
                  />
                ) : (
                  <p className="text-xs sm:text-sm font-bold">{fields.targetGroup}</p>
                )}
              </FloatingBox>

              <FloatingBox
                label="مكان التنفيذ"
                borderColor={palette.border}
                labelColor={palette.label}
              >
                {editing ? (
                  <input
                    type="text"
                    value={fields.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    className="w-full text-center text-xs font-bold border-b border-dashed outline-none"
                  />
                ) : (
                  <p className="text-xs sm:text-sm font-bold">{fields.location}</p>
                )}
              </FloatingBox>

              <FloatingBox
                label="تاريخ التنفيذ"
                borderColor={palette.border}
                labelColor={palette.label}
              >
                {editing ? (
                  <input
                    type="text"
                    value={fields.executionDate}
                    onChange={(e) => updateField('executionDate', e.target.value)}
                    className="w-full text-center text-xs font-bold border-b border-dashed outline-none"
                  />
                ) : (
                  <p className="text-xs sm:text-sm font-bold tabular-nums">{fields.executionDate}</p>
                )}
              </FloatingBox>
            </div>

            {/* Row 2: 4 KPI Boxes */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center tabular-nums">
              <FloatingBox
                label="عدد المستهدفات"
                borderColor={palette.border}
                labelColor={palette.label}
              >
                {editing ? (
                  <input
                    type="text"
                    value={fields.targetCount}
                    onChange={(e) => updateField('targetCount', e.target.value)}
                    className="w-full text-center text-sm font-extrabold border-b border-dashed outline-none"
                  />
                ) : (
                  <p className="text-base sm:text-lg font-extrabold" style={{ color: palette.label }}>
                    {fields.targetCount}
                  </p>
                )}
              </FloatingBox>

              <FloatingBox
                label="إجمالي مرات الدخول"
                borderColor={palette.border}
                labelColor={palette.label}
              >
                {editing ? (
                  <input
                    type="text"
                    value={fields.participantsCount}
                    onChange={(e) => updateField('participantsCount', e.target.value)}
                    className="w-full text-center text-sm font-extrabold border-b border-dashed outline-none"
                  />
                ) : (
                  <p className="text-base sm:text-lg font-extrabold" style={{ color: palette.label }}>
                    {fields.participantsCount}
                  </p>
                )}
              </FloatingBox>

              <FloatingBox
                label="القياس القبلي"
                borderColor={palette.border}
                labelColor={palette.label}
              >
                {editing ? (
                  <input
                    type="text"
                    value={fields.preScore}
                    onChange={(e) => updateField('preScore', e.target.value)}
                    className="w-full text-center text-sm font-extrabold border-b border-dashed outline-none"
                  />
                ) : (
                  <p className="text-base sm:text-lg font-extrabold" style={{ color: palette.label }}>
                    {fields.preScore}
                  </p>
                )}
              </FloatingBox>

              <FloatingBox
                label="القياس البعدي"
                borderColor={palette.border}
                labelColor={palette.label}
              >
                {editing ? (
                  <input
                    type="text"
                    value={fields.postScore}
                    onChange={(e) => updateField('postScore', e.target.value)}
                    className="w-full text-center text-sm font-extrabold border-b border-dashed outline-none"
                  />
                ) : (
                  <p className="text-base sm:text-lg font-extrabold text-[#1F7A4D]">
                    {fields.postScore}
                  </p>
                )}
              </FloatingBox>
            </div>

            {/* Intro Box */}
            <FloatingBox label="المقدمة" borderColor={palette.border} labelColor={palette.label}>
              {editing ? (
                <textarea
                  rows={3}
                  value={fields.intro}
                  onChange={(e) => updateField('intro', e.target.value)}
                  className="w-full text-xs sm:text-[13px] leading-[1.7] border border-dashed rounded p-1.5 outline-none"
                />
              ) : (
                renderLines(fields.intro)
              )}
            </FloatingBox>

            {/* Row 3: Goals & Executed Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FloatingBox label="الأهداف" borderColor={palette.border} labelColor={palette.label}>
                {editing ? (
                  <textarea
                    rows={5}
                    value={fields.goals}
                    onChange={(e) => updateField('goals', e.target.value)}
                    className="w-full text-xs sm:text-[13px] leading-[1.7] border border-dashed rounded p-1.5 outline-none"
                  />
                ) : (
                  renderLines(fields.goals)
                )}
              </FloatingBox>

              <FloatingBox
                label="الإجراءات المنفذة"
                borderColor={palette.border}
                labelColor={palette.label}
              >
                {editing ? (
                  <textarea
                    rows={5}
                    value={fields.actions}
                    onChange={(e) => updateField('actions', e.target.value)}
                    className="w-full text-xs sm:text-[13px] leading-[1.7] border border-dashed rounded p-1.5 outline-none"
                  />
                ) : (
                  renderLines(fields.actions)
                )}
              </FloatingBox>
            </div>

            {/* Row 4: Results & Challenges */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FloatingBox
                label="النتائج والأثر"
                borderColor={palette.border}
                labelColor={palette.label}
              >
                {editing ? (
                  <textarea
                    rows={4}
                    value={fields.results}
                    onChange={(e) => updateField('results', e.target.value)}
                    className="w-full text-xs sm:text-[13px] leading-[1.7] border border-dashed rounded p-1.5 outline-none"
                  />
                ) : (
                  renderLines(fields.results)
                )}
              </FloatingBox>

              <FloatingBox
                label="التحديات وإجراءات التحسين"
                borderColor={palette.border}
                labelColor={palette.label}
              >
                {editing ? (
                  <textarea
                    rows={4}
                    value={fields.challenges}
                    onChange={(e) => updateField('challenges', e.target.value)}
                    className="w-full text-xs sm:text-[13px] leading-[1.7] border border-dashed rounded p-1.5 outline-none"
                  />
                ) : (
                  renderLines(fields.challenges)
                )}
              </FloatingBox>
            </div>

            {/* Evidence Section (2 Side-by-Side Uploadable Photo Frames) */}
            <div className="pt-2 space-y-2">
              <p className="text-center text-xs sm:text-sm font-extrabold" style={{ color: palette.label }}>
                الشواهد
              </p>

              <input
                ref={ev1InputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleEvidenceUpload(0, e)}
                className="hidden"
              />
              <input
                ref={ev2InputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleEvidenceUpload(1, e)}
                className="hidden"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {([0, 1] as const).map((idx) => {
                  const imgData = evidence[idx];
                  const label = idx === 0 ? 'صورة الشاهد الأول' : 'صورة الشاهد الثاني';
                  const inputRef = idx === 0 ? ev1InputRef : ev2InputRef;

                  return (
                    <div
                      key={idx}
                      className="relative rounded-xl border-2 h-52 sm:h-56 overflow-hidden flex items-center justify-center group"
                      style={{
                        borderColor: palette.border,
                        backgroundColor: imgData ? '#FFFFFF' : palette.placeholderBg,
                      }}
                    >
                      {imgData ? (
                        <>
                          <img
                            src={imgData}
                            alt={label}
                            className="w-full h-full object-contain p-1.5"
                          />
                          <div className="no-print absolute top-2 left-2 flex gap-1.5 opacity-95">
                            <button
                              type="button"
                              onClick={() => inputRef.current?.click()}
                              className="p-1.5 rounded-lg bg-white/95 border border-black/15 text-[#134857] shadow cursor-pointer"
                              title="تغيير الصورة"
                            >
                              <ImagePlus className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveEvidence(idx)}
                              className="p-1.5 rounded-lg bg-white/95 border border-black/15 text-red-600 shadow cursor-pointer"
                              title="حذف الصورة"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => inputRef.current?.click()}
                          className="w-full h-full flex flex-col items-center justify-center gap-2.5 px-4 cursor-pointer hover:opacity-85 transition-opacity"
                        >
                          <span
                            className="text-xl sm:text-2xl font-extrabold leading-relaxed"
                            style={{ color: palette.label }}
                          >
                            {label}
                          </span>
                          <span className="no-print inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-white border border-black/10 text-[#3E5860]">
                            <ImagePlus className="w-4 h-4" style={{ color: palette.iconColor }} />
                            اضغطي لرفع الصورة
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Digital Evidence QR Barcode Card */}
              {fields.evidenceLink.trim() && (
                <div
                  className="mt-3 rounded-xl border-2 p-3.5 flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-right"
                  style={{
                    borderColor: palette.border,
                    backgroundColor: palette.placeholderBg,
                  }}
                >
                  <QrCodeBox
                    value={fields.evidenceLink.trim()}
                    size={112}
                    darkColor={palette.headerBg}
                  />
                  <div className="space-y-1 max-w-md">
                    <p
                      className="text-xs sm:text-sm font-extrabold"
                      style={{ color: palette.label }}
                    >
                      {fields.evidenceLinkLabel || 'امسحي الباركود للاطلاع على الشواهد والمنجزات'}
                    </p>
                    <p
                      dir="ltr"
                      className="text-[11px] text-[#3E5860] break-all font-mono"
                    >
                      {fields.evidenceLink.trim()}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Extra Editing Fields for Headers & Signatures */}
            {editing && (
              <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-dashed border-gray-300 text-xs">
                <input
                  type="text"
                  value={fields.regionLine}
                  onChange={(e) => updateField('regionLine', e.target.value)}
                  placeholder="الإدارة التعليمية"
                  className="border rounded px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={fields.schoolLine}
                  onChange={(e) => updateField('schoolLine', e.target.value)}
                  placeholder="اسم المدرسة"
                  className="border rounded px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={fields.academicYear}
                  onChange={(e) => updateField('academicYear', e.target.value)}
                  placeholder="العام الدراسي"
                  className="border rounded px-2.5 py-1.5"
                />
              </div>
            )}

            {/* Signatures Row */}
            <div className="pt-8 grid grid-cols-3 gap-3 text-center text-xs sm:text-[13px]">
              <div className="space-y-1 border-t border-[#C6D5D9] pt-2">
                {editing ? (
                  <>
                    <input
                      type="text"
                      value={fields.sigRightRole}
                      onChange={(e) => updateField('sigRightRole', e.target.value)}
                      className="w-full text-center font-bold border-b border-dashed outline-none"
                    />
                    <input
                      type="text"
                      value={fields.sigRightName}
                      onChange={(e) => updateField('sigRightName', e.target.value)}
                      className="w-full text-center border-b border-dashed outline-none"
                    />
                  </>
                ) : (
                  <>
                    <p className="font-bold" style={{ color: palette.label }}>
                      {fields.sigRightRole}
                    </p>
                    <p className="text-[#3C4F55] font-semibold">{fields.sigRightName}</p>
                  </>
                )}
              </div>

              <div className="space-y-1 border-t border-[#C6D5D9] pt-2">
                {editing ? (
                  <>
                    <input
                      type="text"
                      value={fields.sigCenterRole}
                      onChange={(e) => updateField('sigCenterRole', e.target.value)}
                      className="w-full text-center font-bold border-b border-dashed outline-none"
                    />
                    <input
                      type="text"
                      value={fields.sigCenterName}
                      onChange={(e) => updateField('sigCenterName', e.target.value)}
                      className="w-full text-center border-b border-dashed outline-none"
                    />
                  </>
                ) : (
                  <>
                    <p className="font-bold" style={{ color: palette.label }}>
                      {fields.sigCenterRole}
                    </p>
                    <p className="text-[#3C4F55] font-semibold">{fields.sigCenterName}</p>
                  </>
                )}
              </div>

              <div className="space-y-1 border-t border-[#C6D5D9] pt-2">
                {editing ? (
                  <>
                    <input
                      type="text"
                      value={fields.sigLeftRole}
                      onChange={(e) => updateField('sigLeftRole', e.target.value)}
                      className="w-full text-center font-bold border-b border-dashed outline-none"
                    />
                    <input
                      type="text"
                      value={fields.sigLeftName}
                      onChange={(e) => updateField('sigLeftName', e.target.value)}
                      className="w-full text-center border-b border-dashed outline-none"
                    />
                  </>
                ) : (
                  <>
                    <p className="font-bold" style={{ color: palette.label }}>
                      {fields.sigLeftRole}
                    </p>
                    <p className="text-[#3C4F55] font-semibold">{fields.sigLeftName}</p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Official Footer Band */}
          <footer
            className="px-6 py-2.5 text-center text-[11px] font-bold text-white/95"
            style={{ backgroundColor: palette.footerBg }}
          >
            {fields.footerLabel}
          </footer>
        </article>
        </>
      )}

      {/* Mode 2: Individual Student Final Report */}
      {mode === 'student' &&
        (!student ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--muted)]">
            سجّلي اسم الطالبة من تبويب «دخول الطالبة» لإصدار تقريرها الفردي المفصل هنا.
          </div>
        ) : (
          (() => {
            const overall = computeOverallStats(student.ans);
            const myRank = liveStats.ranked.findIndex((r) => r.s.key === student.key) + 1;

            return (
              <article
                ref={studentRef}
                className="print-surface rounded-2xl border-2 border-[#DFBFD0] bg-white text-[#240C20] p-6 sm:p-8 space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DFBFD0] pb-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        logos.moeLogoColor === 'black'
                          ? renderedMoeUrl
                          : (logos.moeLogo ?? '/moe-logo.png')
                      }
                      alt="شعار وزارة التعليم"
                      className="h-12 w-auto object-contain rounded-md p-1"
                    />
                    {logos.schoolLogo && (
                      <img
                        src={logos.schoolLogo}
                        alt="شعار المدرسة"
                        className="h-12 w-auto max-w-[80px] object-contain bg-white rounded-md p-1 border border-[#DFBFD0]"
                      />
                    )}
                    <div className="space-y-0.5">
                      <h2 className="font-calligraphy text-2xl sm:text-3xl font-extrabold text-[#4A1942]">
                        التقرير الختامي للطالبة
                      </h2>
                      <p className="text-xs text-[#5B3852]">
                        رحلة نحو الإتقان · الثانوية الثامنة بالطائف
                      </p>
                    </div>
                  </div>
                  <div className="text-xs text-[#5B3852] tabular-nums">
                    {new Date().toLocaleDateString('ar-SA')}
                  </div>
                </div>

                {liveStats.topActive && (
                  <div
                    className="rounded-2xl border-2 border-[#D9A74A] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4"
                    style={{
                      background: 'linear-gradient(135deg, #FFF9EB 0%, #FBF3F7 100%)',
                    }}
                  >
                    <div className="flex items-center gap-3.5 text-center sm:text-right">
                      <div className="w-14 h-14 rounded-full bg-[#FFEBB3] border-2 border-[#D9A74A] flex items-center justify-center shrink-0">
                        <Trophy className="w-8 h-8 text-[#B8860B]" strokeWidth={1.9} />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-[#9C6E08]">
                          بطلة لوحة الشرف · الأكثر دخولًا على المنصة
                        </p>
                        <p className="text-xl font-extrabold text-[#4A1942]">
                          {liveStats.topActive.s.name}
                        </p>
                        <p className="text-xs text-[#5B3852] tabular-nums">
                          {liveStats.topActive.visits} مرات دخول ·{' '}
                          {liveStats.topActive.stats.correct} إجابة صحيحة
                        </p>
                      </div>
                    </div>
                    {myRank > 0 && (
                      <div className="rounded-xl bg-[#4A1942] text-white px-4 py-2.5 text-center shrink-0 tabular-nums">
                        <span className="block text-xs text-[#F5C2D4]">ترتيبكِ الحالي</span>
                        <span className="block text-lg font-extrabold">المركز {myRank}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
                  <div className="rounded-xl bg-[#F5E2EC] p-3">
                    <p className="text-xs text-[#5B3852]">الاسم</p>
                    <p className="font-bold text-[#240C20]">{student.name}</p>
                  </div>
                  <div className="rounded-xl bg-[#F5E2EC] p-3">
                    <p className="text-xs text-[#5B3852]">المدرسة</p>
                    <p className="font-bold text-[#240C20]">{student.school ?? DEFAULT_SCHOOL}</p>
                  </div>
                  <div className="rounded-xl bg-[#F5E2EC] p-3">
                    <p className="text-xs text-[#5B3852]">الصف والفصل</p>
                    <p className="font-bold text-[#240C20]">
                      {student.grade} · {student.cls}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F5E2EC] p-3 tabular-nums">
                    <p className="text-xs text-[#5B3852]">نسبة الإنجاز</p>
                    <p className="font-extrabold text-[#4A1942]">{formatPct(overall.completion)}</p>
                  </div>
                  <div className="rounded-xl bg-[#F5E2EC] p-3 tabular-nums">
                    <p className="text-xs text-[#5B3852]">نسبة الإتقان</p>
                    <p className="font-extrabold text-[#247558]">{formatPct(overall.mastery)}</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#DFBFD0] text-xs text-[#5B3852]">
                        <th className="py-3 text-right font-bold">المادة</th>
                        <th className="py-3 text-right font-bold">الأسئلة المجابة</th>
                        <th className="py-3 text-right font-bold">الإجابات الصحيحة</th>
                        <th className="py-3 text-right font-bold">الإنجاز</th>
                        <th className="py-3 text-right font-bold">الإتقان</th>
                        <th className="py-3 text-right font-bold">الحالة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFBFD0] tabular-nums">
                      {SUBJECTS.map((s) => {
                        const st = computeSubjectStats(s.id, student.ans);
                        const status =
                          st.done === 0
                            ? 'لم تبدأ'
                            : st.mastery >= PASS_THRESHOLD
                              ? 'متقنة'
                              : 'قيد التحسن';
                        return (
                          <tr key={s.id}>
                            <td className="py-3 font-bold">{s.name}</td>
                            <td className="py-3">
                              {st.done}/{st.total}
                            </td>
                            <td className="py-3">{st.correct}</td>
                            <td className="py-3">{formatPct(st.completion)}</td>
                            <td className="py-3 font-bold">{formatPct(st.mastery)}</td>
                            <td className="py-3 text-xs font-bold">{status}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="pt-4 border-t border-[#DFBFD0] flex flex-wrap justify-between text-xs text-[#5B3852] gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    إعداد وتصميم: أ. ماجدة الزهراني
                  </span>
                  <span>مديرة المدرسة: أ. ريم المالكي</span>
                </div>
              </article>
            );
          })()
        ))}
    </div>
  );
}
