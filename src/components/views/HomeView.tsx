import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Atom,
  Award,
  BookOpen,
  Box,
  Building2,
  FlaskConical,
  Leaf,
  Microscope,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ELEMENTS,
  FLASHCARDS,
  QUESTIONS,
  REVISION_ITEMS,
  SCIENCE_3D_MODELS,
  SUBJECTS,
  computeOverallStats,
  computeSubjectStats,
  formatPct,
} from '../../data';
import { DEFAULT_SCHOOL } from '../../store/useAppStore';
import type { StudentRecord, SubjectId, TabId } from '../../types';
import { BADGE_TONE_CLASSES, computeStudentBadges } from '../../utils/badges';
import { computeSchoolRankings, getStudentOverallStats } from '../../utils/schoolStats';
import { LiveClockBanner } from '../LiveClockBanner';
import { Vision2030Section } from '../Vision2030Section';
import { tintLogoTransparent } from '../../utils/pdfExport';

interface HomeViewProps {
  student: StudentRecord | null;
  allStudents: StudentRecord[];
  onSelectSubject: (id: SubjectId) => void;
  onNavigate: (tab: TabId) => void;
}

const SUBJECT_ICONS: Record<SubjectId, typeof Atom> = {
  chem: Atom,
  phys: Zap,
  bio: Microscope,
  eco: Leaf,
};

export function HomeView({
  student,
  allStudents,
  onSelectSubject,
  onNavigate,
}: HomeViewProps) {
  const overall = computeOverallStats(student?.ans ?? {});
  const [whiteMoeUrl, setWhiteMoeUrl] = useState<string>('/moe-logo.png');

  useEffect(() => {
    let active = true;
    tintLogoTransparent('/moe-logo.png', '#FFFFFF').then((dataUrl) => {
      if (active && dataUrl) setWhiteMoeUrl(dataUrl);
    });
    return () => {
      active = false;
    };
  }, []);
  const schoolRankings = computeSchoolRankings(allStudents);
  const topSchool = schoolRankings[0];

  const platformStar = [...allStudents]
    .map((s) => ({
      student: s,
      visits: s.visits ?? 1,
      stats: getStudentOverallStats(s),
    }))
    .sort((a, b) => {
      if (b.visits !== a.visits) return b.visits - a.visits;
      if (b.stats.correct !== a.stats.correct) return b.stats.correct - a.stats.correct;
      return b.stats.done - a.stats.done;
    })[0];

  const badgeShowcase = computeStudentBadges(student ?? platformStar?.student ?? null, allStudents);

  const handleOpenSubject = (id: SubjectId) => {
    onSelectSubject(id);
    onNavigate(student ? 'ex' : 'reg');
  };

  const totalStudentVisits = allStudents.reduce((acc, s) => acc + (s.visits ?? 1), 0);

  return (
    <div className="space-y-6">
      {/* Live Clock, Hijri/Gregorian Calendar & Visits Counter */}
      <LiveClockBanner totalStudentVisits={totalStudentVisits} />

      {/* Saudi Vision 2030 Pillars & Goals Section */}
      <Vision2030Section />

      {/* Hero Banner */}
      <section
        className="rounded-3xl p-7 sm:p-11 text-white relative overflow-hidden shadow-lg border border-[#D9A74A]/45 text-center"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, rgba(235,194,102,0.24), transparent 55%), radial-gradient(circle at 15% 95%, rgba(242,184,204,0.25), transparent 45%), radial-gradient(circle at 88% 95%, rgba(212,120,155,0.28), transparent 45%), linear-gradient(145deg, #3D1236 0%, #581F4E 50%, #4A1942 100%)',
        }}
      >
        <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center space-y-4">
          {/* Official Ministry of Education Logo (true pure-white transparent PNG, matches Final Report) */}
          <img
            src={whiteMoeUrl}
            alt="شعار وزارة التعليم"
            className="h-16 sm:h-20 w-auto object-contain"
          />

          <p className="text-xs sm:text-sm text-[#FFD97D] font-bold tracking-wide">
            المملكة العربية السعودية · الثانوية الثامنة بالطائف
          </p>

          {/* Golden Centered Title */}
          <div className="space-y-2.5">
            <h2
              className="font-calligraphy text-4xl sm:text-6xl font-extrabold leading-[1.35] bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, #FFF3BE 0%, #F4C95D 38%, #D49B2A 68%, #FFE9A3 100%)',
                filter: 'drop-shadow(0 3px 10px rgba(212, 155, 42, 0.35))',
              }}
            >
              رحلة نحو الإتقان
            </h2>
            <div className="flex items-center justify-center gap-2.5">
              <span className="h-px w-16 sm:w-24 bg-gradient-to-l from-[#FFD97D] to-transparent" />
              <span className="w-2 h-2 rotate-45 bg-[#FFD97D] inline-block" />
              <span className="h-px w-16 sm:w-24 bg-gradient-to-r from-[#FFD97D] to-transparent" />
            </div>
          </div>

          <p className="text-sm sm:text-base text-white/92 leading-relaxed max-w-2xl">
            منصة تعليمية تفاعلية متكاملة لإتقان الكيمياء، الفيزياء، الأحياء، وعلم البيئة من خلال تدريبات متدرجة مع تغذية راجعة فورية، وحقيبة تحصيلي، ومختبر افتراضي، ومجسمات ثلاثية الأبعاد وجدول دوري هولوجرامي.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate(student ? 'ex' : 'reg')}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-[#2A0E26] hover:bg-white transition-colors cursor-pointer whitespace-nowrap shadow-md"
              style={{
                background: 'linear-gradient(135deg, #FFE494 0%, #E7B748 100%)',
              }}
            >
              {student ? 'متابعة التدريبات' : 'ابدئي رحلتك الآن'}
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('xlab')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold border border-[#FFD97D]/45 bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Box className="w-4 h-4" />
              مختبر العلوم 3D
            </button>
          </div>
        </div>
      </section>

      {/* Spotlight Row: Top School & Platform Star */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top School Card */}
        <div
          className="rounded-3xl border-2 border-[#D9A74A] p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-sm"
          style={{
            background:
              'radial-gradient(circle at 10% 10%, rgba(235,194,102,0.22), transparent 55%), var(--surface)',
          }}
        >
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FFEBB3] border-2 border-[#D9A74A] text-[#9C6E08] flex items-center justify-center shrink-0">
              <Building2 className="w-7 h-7" />
            </div>
            <div className="space-y-1 flex-1 min-w-0">
              <p className="text-xs font-bold text-[#9C6E08] dark:text-[#FFD97D] inline-flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" />
                المدرسة المتصدرة الآن
              </p>
              <h3 className="text-xl font-extrabold text-[var(--ink)] leading-snug">
                {topSchool ? topSchool.school : 'بانتظار أول مدرسة مشاركة'}
              </h3>
              <p className="text-xs text-[var(--muted)] tabular-nums leading-relaxed">
                {topSchool
                  ? `${topSchool.totalVisits} مرات دخول · ${topSchool.studentsCount} طالبة · متوسط الإتقان ${formatPct(topSchool.avgMastery)}`
                  : 'سجّلي اسمكِ ومدرستكِ لتتصدر مدرستكِ القائمة وتنال شهادة الشكر والتقدير.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('honor')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#B8860B] text-white hover:bg-[#9C6E08] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-3.5 h-3.5" />
              لوحة الشرف والمدارس
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cert')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border border-[#D9A74A] text-[#8C6106] dark:text-[#FFD97D] hover:bg-[#FFF9EB] dark:hover:bg-[#3A2B12] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Award className="w-3.5 h-3.5" />
              شهادة شكر المدرسة
            </button>
          </div>
        </div>

        {/* Platform Star (Most Active Student) Card */}
        <div
          className="rounded-3xl border-2 border-[#D4789B] p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-sm"
          style={{
            background:
              'radial-gradient(circle at 90% 10%, rgba(212,120,155,0.22), transparent 55%), linear-gradient(145deg, #4A1942 0%, #6B2A5E 100%)',
            color: '#FFFFFF',
          }}
        >
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FFD97D]/20 border-2 border-[#FFD97D] text-[#FFD97D] flex items-center justify-center shrink-0">
              <Star className="w-8 h-8 fill-[#FFD97D]" />
            </div>
            <div className="space-y-1 flex-1 min-w-0">
              <p className="text-xs font-bold text-[#FFD97D] inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-[#FFD97D]" />
                نجمة المنصة · الأكثر دخولًا وتفاعلًا
              </p>
              <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-snug">
                {platformStar ? platformStar.student.name : 'كوني أول نجمة للمنصة!'}
              </h3>
              <p className="text-xs text-[#F5C2D4] tabular-nums leading-relaxed">
                {platformStar
                  ? `${platformStar.student.school ?? DEFAULT_SCHOOL} · ${platformStar.visits} مرات دخول · إتقان ${formatPct(platformStar.stats.mastery)}`
                  : 'أكثري من الدخول وحل الأسئلة لتحصلي على وسام نجمة المنصة وكأس التفاعل.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate(student ? 'me' : 'reg')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#FFD97D] text-[#33102D] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Star className="w-3.5 h-3.5" />
              {student ? 'عرض أوسمتي' : 'سجّلي ونافسي الآن'}
            </button>
          </div>
        </div>
      </section>

      {/* Encouraging Badges Strip */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold text-[var(--ink)] inline-flex items-center gap-2">
              <Star className="w-5 h-5 text-[#B8860B] fill-[#FFD97D]" />
              الأوسمة التشجيعية للطالبات الأكثر دخولًا
            </h3>
            <p className="text-xs text-[var(--muted)]">
              كل زيارة وحل جديد يقرّبكِ من فتح الأوسمة الذهبية وحمل لقب نجمة المنصة
            </p>
          </div>
          {student && (
            <button
              type="button"
              onClick={() => onNavigate('me')}
              className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
            >
              عرض جميع إنجازاتي
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          {badgeShowcase.map((b) => {
            const Icon = b.icon;
            const tone = BADGE_TONE_CLASSES[b.tone];
            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-3 text-center space-y-1.5 transition-all ${
                  b.earned
                    ? `${tone.card} shadow-sm`
                    : 'border-dashed border-[var(--border)] bg-[var(--bg)] opacity-80'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full mx-auto flex items-center justify-center ${
                    b.earned ? tone.iconWrap : 'bg-[var(--surface-alt)] text-[var(--muted)]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <p
                  className={`text-xs font-extrabold leading-snug ${
                    b.earned ? tone.text : 'text-[var(--ink)]'
                  }`}
                >
                  {b.title}
                </p>
                <p className="text-[11px] text-[var(--muted)] leading-snug">{b.hint}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Platform Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--muted)]">بنك الأسئلة</p>
          <p className="text-2xl font-extrabold text-[var(--primary)] tabular-nums mt-1">
            {QUESTIONS.length}
          </p>
          <p className="text-xs text-[var(--muted)] mt-0.5">سؤال مع شرح الإجابة</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--muted)]">المجسمات العلمية</p>
          <p className="text-2xl font-extrabold text-[var(--primary)] tabular-nums mt-1">
            {SCIENCE_3D_MODELS.length}
          </p>
          <p className="text-xs text-[var(--muted)] mt-0.5">نموذج 3D تفاعلي</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--muted)]">العناصر الكيميائية</p>
          <p className="text-2xl font-extrabold text-[var(--primary)] tabular-nums mt-1">
            {ELEMENTS.length}
          </p>
          <p className="text-xs text-[var(--muted)] mt-0.5">جدول دوري هولوجرامي</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--muted)]">موارد المراجعة</p>
          <p className="text-2xl font-extrabold text-[var(--primary)] tabular-nums mt-1">
            {FLASHCARDS.length + REVISION_ITEMS.length}
          </p>
          <p className="text-xs text-[var(--muted)] mt-0.5">بطاقة وسؤال تحصيلي</p>
        </div>
      </section>

      {/* Active Student Banner */}
      {student && (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[var(--muted)]">
              {student.school ?? DEFAULT_SCHOOL} · {student.grade} · فصل {student.cls}
            </p>
            <h3 className="text-lg font-bold text-[var(--ink)]">
              أهلًا بعودتك، {student.name}
            </h3>
            <p className="text-sm text-[var(--muted)] tabular-nums">
              أنجزتِ {overall.done} من {overall.total} سؤالًا · نسبة الإتقان الحالية{' '}
              <strong className="text-[var(--primary)]">{formatPct(overall.mastery)}</strong>
            </p>
          </div>
          <div className="w-full sm:w-56 space-y-1.5">
            <div className="flex justify-between text-xs font-bold tabular-nums">
              <span>نسبة الإنجاز</span>
              <span>{formatPct(overall.completion)}</span>
            </div>
            <div className="h-2.5 rounded-full bg-[var(--surface-alt)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.round(overall.completion * 100)}%`,
                  background: 'linear-gradient(90deg, var(--accent-soft), var(--primary))',
                }}
              />
            </div>
          </div>
        </section>
      )}

      {/* Subject Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-[var(--ink)]">اختاري مادتك العلمية</h3>
          <span className="text-xs text-[var(--muted)]">٤ مواد · تدريبات متدرجة</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SUBJECTS.map((sub) => {
            const Icon = SUBJECT_ICONS[sub.id];
            const stats = computeSubjectStats(sub.id, student?.ans ?? {});
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => handleOpenSubject(sub.id)}
                className="text-right rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer flex flex-col gap-3"
              >
                <div className="w-11 h-11 rounded-xl bg-[var(--surface-alt)] flex items-center justify-center text-[var(--primary)]">
                  <Icon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-lg font-bold text-[var(--ink)]">{sub.name}</h4>
                  <p className="text-xs text-[var(--muted)] tabular-nums">
                    {stats.skills.length} مراحل · {stats.total} سؤالًا
                  </p>
                </div>
                <div className="mt-auto pt-2 space-y-1.5">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span className="text-[var(--muted)]">التقدم</span>
                    <span className="font-bold text-[var(--primary)]">
                      {formatPct(stats.completion)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.round(stats.completion * 100)}%`,
                        backgroundColor: 'var(--success)',
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Explore Section */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('vlab')}
          className="text-right rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:bg-[var(--surface-alt)]/60 transition-colors cursor-pointer space-y-2"
        >
          <FlaskConical className="w-6 h-6 text-[var(--accent)]" />
          <h4 className="font-bold text-[var(--ink)]">المختبر الافتراضي</h4>
          <p className="text-sm text-[var(--muted)] leading-relaxed">
            ٨ تجارب تفاعلية بالرسوم البيانية: المعايرة، بويل، أوم، المقذوفات، الإنزيم، مربع بانيت، نمو الجماعة، وهرم الطاقة.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('bag')}
          className="text-right rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:bg-[var(--surface-alt)]/60 transition-colors cursor-pointer space-y-2"
        >
          <Award className="w-6 h-6 text-[var(--accent)]" />
          <h4 className="font-bold text-[var(--ink)]">حقيبة التحصيلي</h4>
          <p className="text-sm text-[var(--muted)] leading-relaxed">
            اختبارات محاكية مؤقتة مع سجل درجاتك، بالإضافة إلى {REVISION_ITEMS.length} سؤال وجواب للمراجعة السريعة.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('cards')}
          className="text-right rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:bg-[var(--surface-alt)]/60 transition-colors cursor-pointer space-y-2"
        >
          <BookOpen className="w-6 h-6 text-[var(--accent)]" />
          <h4 className="font-bold text-[var(--ink)]">البطاقات والمرجع</h4>
          <p className="text-sm text-[var(--muted)] leading-relaxed">
            {FLASHCARDS.length} بطاقة استذكار ثلاثية الأبعاد قابلة للقلب مع تتبع الحفظ، وملخصات شاملة لجميع المواد.
          </p>
        </button>
      </section>

      {/* Participating & Implementing Teachers Cards */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7 space-y-5">
        <div className="text-center space-y-1">
          <p className="text-xs font-bold text-[var(--accent)]">الثانوية الثامنة بالطائف</p>
          <h3 className="font-calligraphy text-2xl sm:text-3xl font-extrabold text-[var(--primary)]">
            المعلمات المشاركات والمنفذات
          </h3>
          <p className="text-xs text-[var(--muted)]">
            فريق التميّز العلمي في إعداد وتنفيذ منصة «رحلة نحو الإتقان»
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              dept: 'معلمات الأحياء',
              icon: Microscope,
              accent: 'border-[#3C9A77]/50 bg-[#EEF9F4]/60 dark:bg-[#113125]/35',
              iconWrap: 'bg-[#D6F1E5] text-[#1F7A4D] dark:bg-[#1A4B38] dark:text-[#8BE0B9]',
              titleColor: 'text-[#1F7A4D] dark:text-[#8BE0B9]',
              teachers: [
                'أستاذة نجلاء الحصيني',
                'أستاذة مها الثبيتي',
                'أستاذة ماجدة الزهراني',
              ],
            },
            {
              dept: 'معلمات الكيمياء',
              icon: Atom,
              accent: 'border-[#D4789B]/55 bg-[#FDF1F6]/70 dark:bg-[#3E1A2D]/35',
              iconWrap: 'bg-[#F8DCE6] text-[#9C3862] dark:bg-[#5A243F] dark:text-[#F5C2D4]',
              titleColor: 'text-[#9C3862] dark:text-[#F5C2D4]',
              teachers: ['أستاذة حنان الزايدي', 'أستاذة سهام اللهيبي'],
            },
            {
              dept: 'معلمات الفيزياء',
              icon: Zap,
              accent: 'border-[#D9A74A]/60 bg-[#FFF9EB]/75 dark:bg-[#3A2B12]/35',
              iconWrap: 'bg-[#FFEBB3] text-[#9C6E08] dark:bg-[#574018] dark:text-[#FFD97D]',
              titleColor: 'text-[#9C6E08] dark:text-[#FFD97D]',
              teachers: [
                'أستاذة أمل الطلحي',
                'أستاذة عزة الثبيتي',
                'أستاذة نوف الأحمري',
              ],
            },
          ].map((group) => {
            const DeptIcon = group.icon;
            return (
              <div
                key={group.dept}
                className={`rounded-2xl border ${group.accent} p-5 space-y-3.5`}
              >
                <div className="flex items-center gap-3 pb-2.5 border-b border-[var(--border)]/70">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${group.iconWrap}`}
                  >
                    <DeptIcon className="w-5 h-5" />
                  </div>
                  <h4 className={`text-base font-extrabold ${group.titleColor}`}>
                    {group.dept}
                  </h4>
                </div>
                <ul className="space-y-2.5">
                  {group.teachers.map((teacher) => (
                    <li
                      key={teacher}
                      className="flex items-center gap-2.5 text-sm font-bold text-[var(--ink)]"
                    >
                      <Star className="w-3.5 h-3.5 text-[#C9A24D] shrink-0" />
                      <span>{teacher}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
