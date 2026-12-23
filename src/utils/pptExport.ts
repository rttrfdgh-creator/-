import PptxGenJS from 'pptxgenjs';
import {
  QUESTIONS,
  SUBJECTS,
  computeOverallStats,
  computeSubjectStats,
  formatPct,
} from '../data';
import { DEFAULT_SCHOOL } from '../store/useAppStore';
import type { StudentRecord } from '../types';
import { computeSchoolRankings, getStudentOverallStats } from './schoolStats';
import { tintLogoTransparent } from './pdfExport';

const PLUM = '4A1942';
const PLUM_SOFT = '6B2A5E';
const ROSE = 'D4789B';
const BLUSH = 'F5C2D4';
const BG_LIGHT = 'FBF3F7';
const GOLD = 'D9A74A';
const GOLD_BG = 'FFF9EB';
const INK = '240C20';
const MUTED = '5B3852';
const GREEN = '247558';
const FONT = 'Arial';

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const whiteUrl = await tintLogoTransparent('/moe-logo.png', '#FFFFFF');
    if (whiteUrl) return whiteUrl;
    const res = await fetch('/moe-logo.png');
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('logo read error'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/**
 * Generates a styled Arabic RTL PowerPoint (.pptx) report presentation
 * summarizing student progress, honor board champion, and question bank stats.
 */
export async function exportStudentsToPowerPoint(students: StudentRecord[]): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.rtlMode = true;
  pptx.title = 'رحلة نحو الإتقان — التقرير العام';
  pptx.author = 'أ. ماجده الزهراني — الثانوية الثامنة بالطائف';

  const logoData = await loadLogoDataUrl();
  const today = new Date().toLocaleDateString('ar-SA');

  const rows = [...students]
    .map((s) => ({
      student: s,
      stats: getStudentOverallStats(s),
      visits: s.visits ?? 1,
    }))
    .sort((a, b) => {
      if (b.stats.correct !== a.stats.correct) return b.stats.correct - a.stats.correct;
      return b.visits - a.visits;
    });

  const count = rows.length;
  const avgCompletion = count
    ? rows.reduce((a, r) => a + r.stats.completion, 0) / count
    : 0;
  const avgMastery = count
    ? rows.reduce((a, r) => a + r.stats.mastery, 0) / count
    : 0;
  const completedAll = rows.filter((r) => r.stats.completion >= 1).length;
  const topActive = [...rows].sort((a, b) => {
    if (b.visits !== a.visits) return b.visits - a.visits;
    return b.stats.correct - a.stats.correct;
  })[0];

  // --- Slide 1: Cover Slide ---
  const s1 = pptx.addSlide();
  s1.background = { color: PLUM };

  // Subtle decorative accent strip
  s1.addShape('rect', {
    x: 0,
    y: 5.15,
    w: 10,
    h: 0.47,
    fill: { color: ROSE },
    line: { color: ROSE },
  });

  if (logoData) {
    s1.addImage({
      data: logoData,
      x: 4.15,
      y: 0.45,
      w: 1.7,
      h: 1.1,
      sizing: { type: 'contain', w: 1.7, h: 1.1 },
    });
  }

  s1.addText('المملكة العربية السعودية · وزارة التعليم · الثانوية الثامنة بالطائف', {
    x: 0.5,
    y: 1.7,
    w: 9,
    h: 0.45,
    fontFace: FONT,
    fontSize: 15,
    color: BLUSH,
    align: 'center',
    bold: true,
    rtlMode: true,
  });

  s1.addText('التقرير العام — رحلة نحو الإتقان', {
    x: 0.5,
    y: 2.3,
    w: 9,
    h: 1.0,
    fontFace: FONT,
    fontSize: 38,
    color: 'FFFFFF',
    align: 'center',
    bold: true,
    rtlMode: true,
  });

  s1.addText('تقرير إنجاز الطالبات وإتقان مهارات العلوم (الكيمياء · الفيزياء · الأحياء · علم البيئة)', {
    x: 0.8,
    y: 3.35,
    w: 8.4,
    h: 0.6,
    fontFace: FONT,
    fontSize: 16,
    color: BLUSH,
    align: 'center',
    rtlMode: true,
  });

  s1.addText(`إعداد وتصميم: أ. ماجده الزهراني   |   مديرة المدرسة: أ. ريم المالكي   |   ${today}`, {
    x: 0.5,
    y: 4.45,
    w: 9,
    h: 0.45,
    fontFace: FONT,
    fontSize: 13,
    color: 'FFFFFF',
    align: 'center',
    rtlMode: true,
  });

  // --- Slide 2: KPIs & Question Bank Summary ---
  const s2 = pptx.addSlide();
  s2.background = { color: BG_LIGHT };

  s2.addShape('rect', { x: 0, y: 0, w: 10, h: 0.85, fill: { color: PLUM }, line: { color: PLUM } });
  s2.addText('ملخص المؤشرات العامة للمنصة', {
    x: 0.5,
    y: 0.18,
    w: 9,
    h: 0.5,
    fontFace: FONT,
    fontSize: 24,
    color: 'FFFFFF',
    align: 'right',
    bold: true,
    rtlMode: true,
  });

  const kpis = [
    { label: 'الطالبات المسجلات', val: String(count), color: PLUM },
    { label: 'متوسط الإنجاز', val: formatPct(avgCompletion), color: '9C3862' },
    { label: 'متوسط الإتقان', val: formatPct(avgMastery), color: GREEN },
    { label: 'أكملن الرحلة', val: String(completedAll), color: PLUM_SOFT },
  ];

  kpis.forEach((k, idx) => {
    const xPos = 7.45 - idx * 2.3;
    s2.addShape('roundRect', {
      x: xPos,
      y: 1.25,
      w: 2.05,
      h: 1.45,
      fill: { color: 'FFFFFF' },
      line: { color: 'DFBFD0', width: 1.2 },
      rectRadius: 0.12,
    });
    s2.addText(k.val, {
      x: xPos,
      y: 1.48,
      w: 2.05,
      h: 0.65,
      fontFace: FONT,
      fontSize: 32,
      color: k.color,
      align: 'center',
      bold: true,
    });
    s2.addText(k.label, {
      x: xPos,
      y: 2.15,
      w: 2.05,
      h: 0.4,
      fontFace: FONT,
      fontSize: 13,
      color: MUTED,
      align: 'center',
      bold: true,
      rtlMode: true,
    });
  });

  s2.addText(`بنك الأسئلة حسب المادة (الإجمالي: ${QUESTIONS.length} سؤالًا)`, {
    x: 0.5,
    y: 3.05,
    w: 9,
    h: 0.4,
    fontFace: FONT,
    fontSize: 16,
    color: PLUM,
    align: 'right',
    bold: true,
    rtlMode: true,
  });

  const bankTableRows: PptxGenJS.TableRow[] = [
    [
      { text: 'عدد الأسئلة', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: 'عدد المراحل', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: 'المادة العلمية', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
    ],
    ...SUBJECTS.map((sub) => {
      const st = computeSubjectStats(sub.id, {});
      return [
        { text: String(st.total), options: { align: 'center' as const, color: INK } },
        { text: String(st.skills.length), options: { align: 'center' as const, color: INK } },
        { text: sub.name, options: { align: 'center' as const, bold: true, color: PLUM } },
      ];
    }),
  ];

  s2.addTable(bankTableRows, {
    x: 1.0,
    y: 3.55,
    w: 8.0,
    fontFace: FONT,
    fontSize: 14,
    border: { pt: 0.75, color: 'DFBFD0' },
    fill: { color: 'FFFFFF' },
    rowH: 0.42,
    colW: [2.3, 2.3, 3.4],
  });

  // --- Slide 3: Honor Board Champion Trophy Slide ---
  if (topActive) {
    const s3 = pptx.addSlide();
    s3.background = { color: PLUM };

    s3.addShape('roundRect', {
      x: 1.0,
      y: 0.75,
      w: 8.0,
      h: 4.1,
      fill: { color: GOLD_BG },
      line: { color: GOLD, width: 3 },
      rectRadius: 0.18,
    });

    s3.addText('🏆', {
      x: 4.2,
      y: 1.05,
      w: 1.6,
      h: 0.9,
      fontSize: 54,
      align: 'center',
    });

    s3.addText('بطلة لوحة الشرف · الأكثر دخولًا وتفاعلًا', {
      x: 1.4,
      y: 2.0,
      w: 7.2,
      h: 0.45,
      fontFace: FONT,
      fontSize: 18,
      color: '9C6E08',
      align: 'center',
      bold: true,
      rtlMode: true,
    });

    s3.addText(topActive.student.name, {
      x: 1.4,
      y: 2.55,
      w: 7.2,
      h: 0.75,
      fontFace: FONT,
      fontSize: 32,
      color: PLUM,
      align: 'center',
      bold: true,
      rtlMode: true,
    });

    s3.addText(
      `${topActive.student.school ?? DEFAULT_SCHOOL} · ${topActive.student.grade} · فصل ${topActive.student.cls}`,
      {
        x: 1.4,
        y: 3.3,
        w: 7.2,
        h: 0.4,
        fontFace: FONT,
        fontSize: 15,
        color: MUTED,
        align: 'center',
        rtlMode: true,
      },
    );

    s3.addText(
      `مرات الدخول: ${topActive.visits}   |   الإجابات الصحيحة: ${topActive.stats.correct}   |   الإتقان: ${formatPct(topActive.stats.mastery)}`,
      {
        x: 1.2,
        y: 3.9,
        w: 7.6,
        h: 0.55,
        fontFace: FONT,
        fontSize: 16,
        color: PLUM,
        align: 'center',
        bold: true,
        rtlMode: true,
      },
    );
  }

  // --- Slide: School Rankings Slide ---
  const schoolRankings = computeSchoolRankings(students);
  if (schoolRankings.length > 0) {
    const topSchool = schoolRankings[0];
    const sSchool = pptx.addSlide();
    sSchool.background = { color: BG_LIGHT };

    sSchool.addShape('rect', { x: 0, y: 0, w: 10, h: 0.85, fill: { color: PLUM }, line: { color: PLUM } });
    sSchool.addText('ترتيب المدارس الأكثر دخولًا وتفاعلًا', {
      x: 0.5,
      y: 0.18,
      w: 9,
      h: 0.5,
      fontFace: FONT,
      fontSize: 22,
      color: 'FFFFFF',
      align: 'right',
      bold: true,
      rtlMode: true,
    });

    sSchool.addShape('roundRect', {
      x: 0.65,
      y: 1.05,
      w: 8.7,
      h: 1.15,
      fill: { color: GOLD_BG },
      line: { color: GOLD, width: 2 },
      rectRadius: 0.14,
    });
    sSchool.addText(`🏆 المدرسة الأكثر دخولًا (لتكريمها بشهادة شكر وتقدير): ${topSchool.school}`, {
      x: 0.9,
      y: 1.2,
      w: 8.2,
      h: 0.45,
      fontFace: FONT,
      fontSize: 17,
      color: PLUM,
      align: 'center',
      bold: true,
      rtlMode: true,
    });
    sSchool.addText(
      `إجمالي مرات الدخول: ${topSchool.totalVisits}   |   عدد الطالبات: ${topSchool.studentsCount}   |   متوسط الإتقان: ${formatPct(topSchool.avgMastery)}`,
      {
        x: 0.9,
        y: 1.68,
        w: 8.2,
        h: 0.38,
        fontFace: FONT,
        fontSize: 13.5,
        color: '9C6E08',
        align: 'center',
        bold: true,
        rtlMode: true,
      },
    );

    const schoolHeader: PptxGenJS.TableRow = [
      { text: 'متوسط الإتقان', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: 'مرات الدخول', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: 'الطالبات', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: 'المدرسة', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: 'المركز', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
    ];
    const schoolBody: PptxGenJS.TableRow[] = schoolRankings.slice(0, 7).map((sc, idx) => [
      { text: formatPct(sc.avgMastery), options: { align: 'center', bold: true, color: GREEN } },
      { text: String(sc.totalVisits), options: { align: 'center', bold: true, color: '9C6E08' } },
      { text: String(sc.studentsCount), options: { align: 'center', color: INK } },
      { text: sc.school, options: { align: 'right', bold: true, color: PLUM } },
      { text: idx === 0 ? '🏆 1' : String(idx + 1), options: { align: 'center', bold: true, color: PLUM } },
    ]);

    sSchool.addTable([schoolHeader, ...schoolBody], {
      x: 0.65,
      y: 2.45,
      w: 8.7,
      fontFace: FONT,
      fontSize: 13,
      border: { pt: 0.75, color: 'DFBFD0' },
      fill: { color: 'FFFFFF' },
      rowH: 0.4,
      colW: [1.5, 1.3, 1.1, 3.9, 0.9],
    });
  }

  // --- Slides 5+: Paginated Students Table ---
  const perSlide = 9;
  const pages = Math.max(1, Math.ceil(rows.length / perSlide));
  for (let p = 0; p < pages; p++) {
    const chunk = rows.slice(p * perSlide, (p + 1) * perSlide);
    const sp = pptx.addSlide();
    sp.background = { color: BG_LIGHT };

    sp.addShape('rect', { x: 0, y: 0, w: 10, h: 0.8, fill: { color: PLUM }, line: { color: PLUM } });
    sp.addText(
      pages > 1 ? `سجل الطالبات (${p + 1} من ${pages})` : 'سجل الطالبات وإنجازاتهن',
      {
        x: 0.5,
        y: 0.16,
        w: 9,
        h: 0.48,
        fontFace: FONT,
        fontSize: 22,
        color: 'FFFFFF',
        align: 'right',
        bold: true,
        rtlMode: true,
      },
    );

    const headerRow: PptxGenJS.TableRow = [
      { text: 'الإتقان', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: 'الإنجاز', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: 'الدخول', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: 'الصف والفصل', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: 'المدرسة', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: 'اسم الطالبة', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
      { text: '#', options: { fill: { color: PLUM }, color: 'FFFFFF', bold: true, align: 'center' } },
    ];

    const bodyRows: PptxGenJS.TableRow[] =
      chunk.length === 0
        ? [
            [
              {
                text: 'لا توجد بيانات طالبات مسجلة في هذا الجهاز بعد.',
                options: { colspan: 7, align: 'center', color: MUTED },
              },
            ],
          ]
        : chunk.map((r, idx) => [
            { text: formatPct(r.stats.mastery), options: { align: 'center', bold: true, color: GREEN } },
            { text: formatPct(r.stats.completion), options: { align: 'center', color: INK } },
            { text: String(r.visits), options: { align: 'center', color: INK } },
            { text: `${r.student.grade} · ${r.student.cls}`, options: { align: 'center', color: MUTED } },
            { text: r.student.school ?? DEFAULT_SCHOOL, options: { align: 'right', color: MUTED } },
            { text: r.student.name, options: { align: 'right', bold: true, color: PLUM } },
            { text: String(p * perSlide + idx + 1), options: { align: 'center', color: INK } },
          ]);

    sp.addTable([headerRow, ...bodyRows], {
      x: 0.35,
      y: 1.05,
      w: 9.3,
      fontFace: FONT,
      fontSize: 11.5,
      border: { pt: 0.75, color: 'DFBFD0' },
      fill: { color: 'FFFFFF' },
      rowH: 0.42,
      colW: [0.95, 0.95, 0.75, 1.5, 2.25, 2.35, 0.55],
    });
  }

  // --- Final Closing Slide ---
  const endSlide = pptx.addSlide();
  endSlide.background = { color: PLUM };
  endSlide.addText('شكرًا لجهودكم وتميّز طالباتنا', {
    x: 0.5,
    y: 1.9,
    w: 9,
    h: 0.85,
    fontFace: FONT,
    fontSize: 34,
    color: 'FFFFFF',
    align: 'center',
    bold: true,
    rtlMode: true,
  });
  endSlide.addText('منصة رحلة نحو الإتقان · الثانوية الثامنة بالطائف', {
    x: 0.5,
    y: 2.85,
    w: 9,
    h: 0.5,
    fontFace: FONT,
    fontSize: 18,
    color: BLUSH,
    align: 'center',
    rtlMode: true,
  });
  endSlide.addText('إعداد وتصميم: أ. ماجده الزهراني   •   مديرة المدرسة: أ. ريم المالكي', {
    x: 0.5,
    y: 3.9,
    w: 9,
    h: 0.5,
    fontFace: FONT,
    fontSize: 14,
    color: 'FFFFFF',
    align: 'center',
    rtlMode: true,
  });

  const dateStamp = new Date().toISOString().slice(0, 10);
  await pptx.writeFile({
    fileName: `رحلة-نحو-الإتقان-عرض-التقرير-${dateStamp}.pptx`,
  });
}
