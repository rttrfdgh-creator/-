import { useEffect, useState, type ReactNode } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Box,
  Briefcase,
  ClipboardCheck,
  FileText,
  FlaskConical,
  GraduationCap,
  Home,
  Layers,
  Lightbulb,
  Menu,
  Microscope,
  Moon,
  PenTool,
  Sun,
  Trophy,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { StudentRecord, TabId } from '../types';
import { tintLogoTransparent } from '../utils/pdfExport';

interface NavItem {
  id: TabId;
  label: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'reg', label: 'دخول الطالبة', icon: UserCheck },
  { id: 'ex', label: 'التدريبات', icon: PenTool },
  { id: 'bag', label: 'حقيبة التحصيلي', icon: Briefcase },
  { id: 'plan', label: 'الخطة العلاجية', icon: ClipboardCheck },
  { id: 'me', label: 'إنجازاتي', icon: Award },
  { id: 'vlab', label: 'المختبر الافتراضي', icon: FlaskConical },
  { id: 'xlab', label: 'مختبر العلوم 3D', icon: Box },
  { id: 'lib', label: 'مكتبتي العلمية', icon: Video },
  { id: 'ref', label: 'مرجع الطالبة', icon: BookOpen },
  { id: 'cards', label: 'بطاقات', icon: Layers },
  { id: 'idea', label: 'أفكار وابتكار', icon: Lightbulb },
  { id: 'cert', label: 'شهاداتي', icon: GraduationCap },
  { id: 'honor', label: 'لوحة الشرف', icon: Trophy },
  { id: 'imp', label: 'قياس الأثر', icon: BarChart3 },
  { id: 'rep', label: 'التقرير الختامي', icon: FileText },
  { id: 't', label: 'دخول المعلمات', icon: Users },
];

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  student: StudentRecord | null;
  darkMode: boolean;
  onToggleDark: () => void;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onSelectTab,
  student,
  darkMode,
  onToggleDark,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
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

  const handleNav = (id: TabId) => {
    onSelectTab(id);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--ink)]">
      {/* Desktop Sidebar */}
      <aside
        className="no-print hidden lg:flex flex-col w-60 shrink-0 sticky top-0 h-screen overflow-y-auto text-white border-l border-white/10"
        style={{
          background: 'linear-gradient(180deg, var(--sidebar-bg), var(--sidebar-bg-end))',
        }}
      >
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
            <Microscope className="w-5 h-5 text-[#F2B8CC]" />
          </div>
          <span className="font-calligraphy text-lg font-extrabold leading-tight whitespace-nowrap text-white">
            رحلة نحو الإتقان
          </span>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1" aria-label="القائمة الرئيسية">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[15px] font-bold transition-colors cursor-pointer whitespace-nowrap text-right ${
                  active
                    ? 'bg-white/18 text-[#F5C2D4] shadow-sm'
                    : 'text-white/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-3 border-t border-white/10 text-xs text-white/65 leading-relaxed">
          تُحفظ البيانات محليًا في متصفح هذا الجهاز
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {drawerOpen && (
        <div
          className="no-print lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            className="relative w-64 max-w-[82vw] h-full overflow-y-auto text-white flex flex-col shadow-2xl"
            style={{
              background: 'linear-gradient(180deg, var(--sidebar-bg), var(--sidebar-bg-end))',
            }}
          >
            <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between">
              <span className="font-calligraphy text-xl font-bold text-white">
                رحلة نحو الإتقان
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="إغلاق القائمة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-3 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer text-right ${
                      active
                        ? 'bg-white/16 text-[#F2B8CC]'
                        : 'text-white/85 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Banner Header */}
        <header
          className="no-print text-white px-4 sm:px-6 py-4 shadow-md"
          style={{
            background: 'linear-gradient(120deg, #4A1942 0%, #6B2A5E 100%)',
          }}
        >
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="w-full md:w-auto flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer shrink-0"
                aria-label="فتح القائمة"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={whiteMoeUrl}
                  alt="شعار وزارة التعليم"
                  className="h-11 sm:h-12 w-auto max-w-[100px] shrink-0 object-contain"
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs text-[#F5C2D4] font-semibold truncate leading-relaxed">
                    المملكة العربية السعودية · الثانوية الثامنة بالطائف
                  </p>
                  <h1 className="font-calligraphy text-xl sm:text-2xl font-extrabold leading-relaxed text-white truncate">
                    رحلة نحو الإتقان
                  </h1>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleDark}
                className="md:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer shrink-0"
                aria-label={darkMode ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
              >
                {darkMode ? <Sun className="w-5 h-5 text-[#F2B8CC]" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap justify-center">
              {student && (
                <span className="hidden sm:inline text-xs text-white/85 ml-1">
                  {student.name}
                </span>
              )}
              <button
                type="button"
                onClick={() => handleNav('reg')}
                className="px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold border border-[#D4789B] bg-white/10 text-white hover:bg-[#D4789B] hover:text-[#2A0E26] transition-colors whitespace-nowrap cursor-pointer"
              >
                {student ? 'ملف الطالبة' : 'دخول الطالبة'}
              </button>
              <button
                type="button"
                onClick={() => handleNav('t')}
                className="px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold border border-white/25 bg-white/5 text-white hover:bg-white/15 transition-colors whitespace-nowrap cursor-pointer"
              >
                دخول المعلمة
              </button>
              <button
                type="button"
                onClick={onToggleDark}
                className="hidden md:inline-flex p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
                aria-label={darkMode ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
                title={darkMode ? 'الوضع الفاتح' : 'الوضع الداكن'}
              >
                {darkMode ? <Sun className="w-4 h-4 text-[#F2B8CC]" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 animate-enter" key={activeTab}>
          {children}
        </main>

        {/* Footer */}
        <footer className="no-print border-t border-[var(--border)] bg-[var(--surface)]/70 py-4 px-4 text-center">
          <p className="font-calligraphy text-base sm:text-lg text-[var(--primary)]">
            إعداد وتصميم: ماجده الزهراني · مديرة المدرسة: أ. ريم المالكي
          </p>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            الثانوية الثامنة بالطائف · تُحفظ بيانات الطالبات وتقدمهن محليًا في متصفح هذا الجهاز
          </p>
        </footer>
      </div>
    </div>
  );
}
