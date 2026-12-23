import * as XLSX from 'xlsx';
import {
  PASS_THRESHOLD,
  QUESTIONS,
  SUBJECTS,
  computeOverallStats,
  computeSubjectStats,
  getSubjectMeta,
} from '../data';
import { DEFAULT_SCHOOL } from '../store/useAppStore';
import type { StudentRecord } from '../types';
import { computeSchoolRankings, getStudentOverallStats } from './schoolStats';

function setRtlAndWidths(ws: XLSX.WorkSheet, widths: number[]) {
  ws['!cols'] = widths.map((wch) => ({ wch }));
  // SheetJS RTL view flag so Excel opens Arabic sheets right-to-left
  (ws as Record<string, unknown>)['!views'] = [{ rightToLeft: true }];
}

function makeWorkbookRtl(wb: XLSX.WorkBook) {
  wb.Workbook = wb.Workbook || {};
  wb.Workbook.Views = [{ RTL: true }];
}

function formatDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Exports a comprehensive RTL Excel (.xlsx) workbook for all students,
 * designed for teachers to archive and track mastery easily.
 */
export function exportStudentsToExcel(students: StudentRecord[]): void {
  const wb = XLSX.utils.book_new();
  makeWorkbookRtl(wb);

  const sorted = [...students]
    .map((s) => ({ student: s, overall: getStudentOverallStats(s) }))
    .sort((a, b) => b.overall.completion - a.overall.completion);

  // Sheet 1: ملخص الطالبات
  const summaryRows: (string | number)[][] = [
    ['التقرير العام — رحلة نحو الإتقان (الثانوية الثامنة بالطائف)'],
    ['إعداد وتصميم: أ. ماجده الزهراني · مديرة المدرسة: أ. ريم المالكي'],
    [`تاريخ التصدير: ${new Date().toLocaleDateString('ar-SA')}`],
    [],
    [
      '#',
      'اسم الطالبة',
      'المدرسة',
      'الصف',
      'الفصل',
      'مرات الدخول',
      'الأسئلة المجابة',
      'إجمالي الأسئلة',
      'الإجابات الصحيحة',
      'نسبة الإنجاز (%)',
      'نسبة الإتقان (%)',
      'أكملت الرحلة',
      'إتقان الكيمياء (%)',
      'إتقان الفيزياء (%)',
      'إتقان الأحياء (%)',
      'إتقان علم البيئة (%)',
      'محاولات التحصيلي',
      'آخر تحديث',
    ],
  ];

  sorted.forEach(({ student, overall }, idx) => {
    const chem = computeSubjectStats('chem', student.ans);
    const phys = computeSubjectStats('phys', student.ans);
    const bio = computeSubjectStats('bio', student.ans);
    const eco = computeSubjectStats('eco', student.ans);
    const updated = student.updatedAt
      ? new Date(student.updatedAt).toLocaleDateString('ar-SA')
      : '—';

    summaryRows.push([
      idx + 1,
      student.name,
      student.school ?? DEFAULT_SCHOOL,
      student.grade,
      student.cls,
      student.visits ?? 1,
      overall.done,
      overall.total,
      overall.correct,
      Math.round(overall.completion * 100),
      Math.round(overall.mastery * 100),
      overall.completion >= 1 ? 'نعم' : 'لا',
      chem.done > 0 ? Math.round(chem.mastery * 100) : 0,
      phys.done > 0 ? Math.round(phys.mastery * 100) : 0,
      bio.done > 0 ? Math.round(bio.mastery * 100) : 0,
      eco.done > 0 ? Math.round(eco.mastery * 100) : 0,
      student.mk.length,
      updated,
    ]);
  });

  if (sorted.length === 0) {
    summaryRows.push(['', 'لا توجد بيانات طالبات مسجلة بعد في هذا الجهاز']);
  }

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  setRtlAndWidths(wsSummary, [5, 24, 26, 14, 9, 13, 14, 14, 15, 15, 15, 13, 15, 15, 15, 16, 15, 14]);
  wsSummary['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 17 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 17 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 17 } },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'ملخص الطالبات');

  // Sheet 2: ترتيب المدارس
  const schoolRankings = computeSchoolRankings(students);
  const schoolRows: (string | number)[][] = [
    ['ترتيب المدارس الأكثر دخولًا وتفاعلًا — لتكريم المدرسة الأولى'],
    [`تاريخ التصدير: ${new Date().toLocaleDateString('ar-SA')}`],
    [],
    [
      'المركز',
      'المدرسة',
      'عدد الطالبات',
      'إجمالي مرات الدخول',
      'الأسئلة المجابة',
      'الإجابات الصحيحة',
      'متوسط الإتقان (%)',
      'متوسط الإنجاز (%)',
    ],
  ];

  schoolRankings.forEach((sc, idx) => {
    schoolRows.push([
      idx + 1,
      sc.school,
      sc.studentsCount,
      sc.totalVisits,
      sc.totalAnswered,
      sc.totalCorrect,
      Math.round(sc.avgMastery * 100),
      Math.round(sc.avgCompletion * 100),
    ]);
  });

  if (schoolRankings.length === 0) {
    schoolRows.push(['', 'لا توجد مدارس مسجلة بعد']);
  }

  const wsSchools = XLSX.utils.aoa_to_sheet(schoolRows);
  setRtlAndWidths(wsSchools, [9, 30, 14, 19, 15, 16, 17, 17]);
  wsSchools['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
  ];
  XLSX.utils.book_append_sheet(wb, wsSchools, 'ترتيب المدارس');

  // Sheet 3: تفصيل المراحل (مع القبلي والبعدي)
  const stageRows: (string | number)[][] = [
    [
      'اسم الطالبة',
      'المدرسة',
      'الصف',
      'الفصل',
      'المادة',
      'المرحلة',
      'الأسئلة المجابة',
      'إجمالي أسئلة المرحلة',
      'الإجابات الصحيحة',
      'نسبة الإتقان (%)',
      'الحالة',
      'الاختبار القبلي (%)',
      'الاختبار البعدي (%)',
    ],
  ];

  sorted.forEach(({ student }) => {
    SUBJECTS.forEach((sub) => {
      const st = computeSubjectStats(sub.id, student.ans);
      st.skills.forEach((sk) => {
        if (sk.done === 0 && student.pr[String(sk.skillIndex)] === undefined) return;
        const pre = student.pr[String(sk.skillIndex)];
        const post = student.po[String(sk.skillIndex)];
        const status =
          sk.done === 0 ? 'لم تبدأ' : sk.ratio >= PASS_THRESHOLD ? 'متقنة' : 'قيد التحسن';
        stageRows.push([
          student.name,
          student.school ?? DEFAULT_SCHOOL,
          student.grade,
          student.cls,
          sub.name,
          sk.name,
          sk.done,
          sk.total,
          sk.correct,
          Math.round(sk.ratio * 100),
          status,
          pre !== undefined ? pre : '—',
          post !== undefined ? post : '—',
        ]);
      });
    });
  });

  const wsStages = XLSX.utils.aoa_to_sheet(stageRows);
  setRtlAndWidths(wsStages, [24, 26, 14, 9, 13, 34, 14, 17, 15, 15, 13, 16, 16]);
  XLSX.utils.book_append_sheet(wb, wsStages, 'تفصيل المراحل');

  // Sheet 4: اختبارات التحصيلي
  const mockRows: (string | number)[][] = [
    ['اسم الطالبة', 'المدرسة', 'الصف', 'الفصل', 'التاريخ', 'النطاق', 'الدرجة', 'الإجمالي', 'النسبة (%)', 'الزمن (ثانية)'],
  ];
  sorted.forEach(({ student }) => {
    student.mk.forEach((m) => {
      mockRows.push([
        student.name,
        student.school ?? DEFAULT_SCHOOL,
        student.grade,
        student.cls,
        m.date,
        m.subject === 'all' ? 'شامل جميع المواد' : getSubjectMeta(m.subject).name,
        m.score,
        m.total,
        m.percent,
        m.durationSec,
      ]);
    });
  });

  const wsMock = XLSX.utils.aoa_to_sheet(mockRows);
  setRtlAndWidths(wsMock, [24, 26, 14, 9, 14, 18, 10, 10, 12, 14]);
  XLSX.utils.book_append_sheet(wb, wsMock, 'اختبارات التحصيلي');

  // Sheet 4: إحصائيات المنصة
  const count = sorted.length;
  const avgCompletion = count
    ? Math.round((sorted.reduce((a, r) => a + r.overall.completion, 0) / count) * 100)
    : 0;
  const avgMastery = count
    ? Math.round((sorted.reduce((a, r) => a + r.overall.mastery, 0) / count) * 100)
    : 0;
  const completedAll = sorted.filter((r) => r.overall.completion >= 1).length;

  const statsRows: (string | number)[][] = [
    ['المؤشر', 'القيمة'],
    ['المدرسة', 'الثانوية الثامنة بالطائف'],
    ['إعداد وتصميم', 'أ. ماجده الزهراني'],
    ['مديرة المدرسة', 'أ. ريم المالكي'],
    ['تاريخ التصدير', new Date().toLocaleDateString('ar-SA')],
    ['عدد الطالبات المسجلات', count],
    ['متوسط الإنجاز (%)', avgCompletion],
    ['متوسط الإتقان (%)', avgMastery],
    ['الطالبات اللاتي أكملن الرحلة', completedAll],
    ['إجمالي أسئلة المنصة', QUESTIONS.length],
    [],
    ['المادة', 'عدد المراحل', 'عدد الأسئلة'],
    ...SUBJECTS.map((s) => {
      const st = computeSubjectStats(s.id, {});
      return [s.name, st.skills.length, st.total];
    }),
  ];

  const wsStats = XLSX.utils.aoa_to_sheet(statsRows);
  setRtlAndWidths(wsStats, [28, 28, 15]);
  XLSX.utils.book_append_sheet(wb, wsStats, 'إحصائيات المنصة');

  XLSX.writeFile(wb, `رحلة-نحو-الإتقان-تقرير-الطالبات-${formatDateStamp()}.xlsx`);
}

/**
 * Exports an individual student's progress report as an RTL Excel (.xlsx) file.
 */
export function exportSingleStudentToExcel(student: StudentRecord): void {
  const wb = XLSX.utils.book_new();
  makeWorkbookRtl(wb);

  const overall = computeOverallStats(student.ans);

  const rows: (string | number)[][] = [
    ['التقرير الختامي للطالبة — رحلة نحو الإتقان (الثانوية الثامنة بالطائف)'],
    [`الاسم: ${student.name} | المدرسة: ${student.school ?? DEFAULT_SCHOOL} | الصف: ${student.grade} | الفصل: ${student.cls}`],
    [
      `تاريخ التقرير: ${new Date().toLocaleDateString('ar-SA')} | الإنجاز: ${Math.round(overall.completion * 100)}% | الإتقان: ${Math.round(overall.mastery * 100)}%`,
    ],
    [],
    ['المادة', 'الأسئلة المجابة', 'إجمالي الأسئلة', 'الإجابات الصحيحة', 'الإنجاز (%)', 'الإتقان (%)', 'الحالة'],
  ];

  SUBJECTS.forEach((s) => {
    const st = computeSubjectStats(s.id, student.ans);
    const status =
      st.done === 0 ? 'لم تبدأ' : st.mastery >= PASS_THRESHOLD ? 'متقنة' : 'قيد التحسن';
    rows.push([
      s.name,
      st.done,
      st.total,
      st.correct,
      Math.round(st.completion * 100),
      Math.round(st.mastery * 100),
      status,
    ]);
  });

  rows.push([]);
  rows.push(['المادة', 'المرحلة', 'المجابة', 'الإجمالي', 'الصحيحة', 'الإتقان (%)', 'القبلي (%)', 'البعدي (%)']);

  SUBJECTS.forEach((s) => {
    const st = computeSubjectStats(s.id, student.ans);
    st.skills.forEach((sk) => {
      rows.push([
        s.name,
        sk.name,
        sk.done,
        sk.total,
        sk.correct,
        sk.done > 0 ? Math.round(sk.ratio * 100) : 0,
        student.pr[String(sk.skillIndex)] ?? '—',
        student.po[String(sk.skillIndex)] ?? '—',
      ]);
    });
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  setRtlAndWidths(ws, [16, 36, 12, 12, 14, 14, 14, 14]);
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 7 } },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'تقرير الطالبة');

  const safeName = student.name.replace(/[\\/:*?"<>|]/g, '').trim() || 'طالبة';
  XLSX.writeFile(wb, `تقرير-${safeName}-${formatDateStamp()}.xlsx`);
}
