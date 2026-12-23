import { useRef, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Compass,
  ImagePlus,
  Landmark,
  Link2,
  PlayCircle,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';

const VISION_PORTRAIT_KEY = 'jm2_vision_portrait';
const VISION_VIDEO_KEY = 'jm2_vision_video_url';
const DEFAULT_PORTRAIT = '/assets/aistudio/IMG_0901_47c8cb96.jpeg';

function readPortrait(): string | null {
  try {
    return localStorage.getItem(VISION_PORTRAIT_KEY);
  } catch {
    return null;
  }
}

function writePortrait(dataUrl: string | null) {
  try {
    if (dataUrl) localStorage.setItem(VISION_PORTRAIT_KEY, dataUrl);
    else localStorage.removeItem(VISION_PORTRAIT_KEY);
  } catch {
    // ignore quota errors
  }
}

function readVideoUrl(): string {
  try {
    return localStorage.getItem(VISION_VIDEO_KEY) || '';
  } catch {
    return '';
  }
}

function writeVideoUrl(url: string) {
  try {
    if (url.trim()) localStorage.setItem(VISION_VIDEO_KEY, url.trim());
    else localStorage.removeItem(VISION_VIDEO_KEY);
  } catch {
    // ignore
  }
}

function toYouTubeEmbedUrl(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      const match = parsed.pathname.match(/\/(?:embed|shorts)\/([^/?#]+)/);
      if (match?.[1]) return `https://www.youtube.com/embed/${match[1]}`;
    }
  } catch {
    return null;
  }
  return null;
}

interface PillarInfo {
  id: 'society' | 'economy' | 'nation';
  title: string;
  subtitle: string;
  icon: typeof Users;
  initiativeGoals: string[];
}

const PILLARS: PillarInfo[] = [
  {
    id: 'society',
    title: 'مجتمع حيوي',
    subtitle: 'قيم راسخة · بيئة عامرة · بنيان متين',
    icon: Users,
    initiativeGoals: [
      'تعزيز قيم التعلّم المستمر والإتقان والمنافسة الإيجابية بين الطالبات والمدارس.',
      'توفير بيئة رقمية آمنة وجاذبة تدمج المعرفة بالمختبرات الافتراضية ومجسمات 3D.',
      'تنمية الوعي البيئي والصحي عبر وحدات الأحياء وعلم البيئة والتجارب العملية.',
    ],
  },
  {
    id: 'economy',
    title: 'اقتصاد مزدهر',
    subtitle: 'فرص مثمرة · استثمار فاعل · تنافسية جاذبة',
    icon: TrendingUp,
    initiativeGoals: [
      'تنمية القدرات البشرية وتأهيل طالبات متميزات في العلوم (الكيمياء، الفيزياء، الأحياء).',
      'رفع الجاهزية للاختبار التحصيلي والمنافسات العلمية للالتحاق بتخصصات المستقبل.',
      'تطوير مهارات التعلم الذاتي والتفكير التحليلي المواكبة للاقتصاد المعرفي.',
    ],
  },
  {
    id: 'nation',
    title: 'وطن طموح',
    subtitle: 'حكومة فاعلة · مواطنة مسؤولة · تعليم مبتكر',
    icon: Landmark,
    initiativeGoals: [
      'توظيف التحول الرقمي والحفظ السحابي في متابعة الإنجاز وقياس الأثر بدقة وشفافية.',
      'تفعيل الشراكة والتكريم بين المدارس عبر لوحة الشرف وشهادات الشكر الرسمية.',
      'دعم التميّز المدرسي وتوثيق المبادرة بتقارير معتمدة قابلة للحفظ (PDF / Excel / PowerPoint).',
    ],
  },
];

const EDUCATION_GOALS = [
  'تنمية القدرات البشرية وإعداد جيل منافس عالميًا',
  'تعزيز مهارات العلوم والرياضيات والتقنية والابتكار',
  'التحول الرقمي وتفعيل المختبرات الافتراضية الحديثة',
  'رفع جودة مخرجات التعليم ونتائج الاختبار التحصيلي',
];

export function Vision2030Section() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const videoFileRef = useRef<HTMLInputElement | null>(null);

  const [portrait, setPortrait] = useState<string | null>(() => readPortrait() ?? DEFAULT_PORTRAIT);
  const [activePillar, setActivePillar] = useState<PillarInfo['id']>('society');

  // Introductory Video state
  const [videoUrl, setVideoUrl] = useState<string>(() => readVideoUrl());
  const [localVideoObjectUrl, setLocalVideoObjectUrl] = useState<string | null>(null);
  const [showVideoForm, setShowVideoForm] = useState<boolean>(false);
  const [videoInput, setVideoInput] = useState<string>(() => readVideoUrl());

  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (result) {
        setPortrait(result);
        writePortrait(result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemovePortrait = () => {
    if (portrait && portrait !== DEFAULT_PORTRAIT) {
      setPortrait(DEFAULT_PORTRAIT);
      writePortrait(null);
    } else {
      setPortrait(null);
      writePortrait(null);
    }
  };

  const handleSaveVideoLink = () => {
    const cleaned = videoInput.trim();
    if (!cleaned) return;
    if (localVideoObjectUrl) {
      URL.revokeObjectURL(localVideoObjectUrl);
      setLocalVideoObjectUrl(null);
    }
    setVideoUrl(cleaned);
    writeVideoUrl(cleaned);
    setShowVideoForm(false);
  };

  const handleUploadLocalVideo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('video/')) return;
    if (localVideoObjectUrl) {
      URL.revokeObjectURL(localVideoObjectUrl);
    }
    const objUrl = URL.createObjectURL(file);
    setLocalVideoObjectUrl(objUrl);
    setVideoUrl('');
    writeVideoUrl('');
    setShowVideoForm(false);
    e.target.value = '';
  };

  const handleRemoveVideo = () => {
    if (localVideoObjectUrl) {
      URL.revokeObjectURL(localVideoObjectUrl);
      setLocalVideoObjectUrl(null);
    }
    setVideoUrl('');
    setVideoInput('');
    writeVideoUrl('');
  };

  const youtubeEmbed = toYouTubeEmbedUrl(videoUrl);
  const hasVideo = Boolean(localVideoObjectUrl || videoUrl);
  const selectedPillar = PILLARS.find((p) => p.id === activePillar) ?? PILLARS[0];

  return (
    <section className="rounded-3xl overflow-hidden border border-[#D9A74A]/50 shadow-lg bg-[#083D2D] text-white">
      {/* Top Banner with Generated Vision 2030 Artwork */}
      <div className="relative p-6 sm:p-8">
        <img
          src="/src/assets/images/vision_2030_banner_1797622676849.jpg"
          alt="خلفية مستوحاة من رؤية المملكة 2030"
          className="absolute inset-0 w-full h-full object-cover object-left opacity-90"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(270deg, rgba(6,44,33,0.92) 0%, rgba(8,61,45,0.78) 55%, rgba(8,61,45,0.35) 100%)',
          }}
        />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Right Text Content */}
          <div className="space-y-3 max-w-2xl text-right flex-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFD97D]">
              <Compass className="w-4 h-4" />
              رؤية المملكة العربية السعودية 2030 · الثانوية الثامنة بالطائف
            </p>
            <h2 className="font-calligraphy text-3xl sm:text-4xl font-extrabold text-white leading-snug">
              همّتنا حتى القمة.. نحو تعليمٍ ملهم ومستقبلٍ مشرق
            </h2>
            <p className="text-sm sm:text-base text-[#E6F4EF] leading-relaxed border-r-2 border-[#D9A74A] pr-3.5">
              «هدفنا الأول أن تكون بلادنا نموذجًا ناجحًا ورائدًا في العالم على كافة الأصعدة، وسنعمل معكم على تحقيق ذلك».
              <span className="block text-xs font-bold text-[#FFD97D] mt-1">
                — صاحب السمو الملكي الأمير محمد بن سلمان بن عبدالعزيز، ولي العهد رئيس مجلس الوزراء
              </span>
            </p>

            {/* Video Action Button */}
            <div className="pt-1 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowVideoForm((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#FFD97D] text-[#063024] hover:bg-white transition-colors cursor-pointer"
              >
                <PlayCircle className="w-4 h-4" />
                {hasVideo ? 'تغيير فيديو البداية' : 'إضافة فيديو تعريفي في البداية'}
              </button>
              {hasVideo && (
                <button
                  type="button"
                  onClick={handleRemoveVideo}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-white/30 bg-black/25 text-white hover:bg-red-600/70 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  إزالة الفيديو
                </button>
              )}
            </div>
          </div>

          {/* Left Uploadable Official Portrait / Emblem Frame */}
          <div className="shrink-0 flex flex-col items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="hidden"
            />
            <div className="relative w-60 sm:w-72 aspect-[7/4] rounded-2xl border-2 border-[#D9A74A] bg-[#0B4F3B]/80 backdrop-blur-xs overflow-hidden flex items-center justify-center shadow-xl">
              {portrait ? (
                <>
                  <img
                    src={portrait}
                    alt="صورة ولي العهد الأمير محمد بن سلمان والعلم السعودي"
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="no-print absolute bottom-2 left-2 flex justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="p-1.5 rounded-lg bg-black/65 text-white hover:bg-black/85 cursor-pointer"
                      title="تغيير الصورة"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleRemovePortrait}
                      className="p-1.5 rounded-lg bg-red-600/85 text-white hover:bg-red-700 cursor-pointer"
                      title={portrait === DEFAULT_PORTRAIT ? 'إخفاء الصورة' : 'استعادة الصورة الافتراضية'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-3 text-center">
                  <button
                    type="button"
                    onClick={() => setPortrait(DEFAULT_PORTRAIT)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#FFD97D] text-[#063024] hover:bg-white transition-colors cursor-pointer"
                  >
                    استعادة الصورة الافتراضية
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-bold border border-[#FFD97D]/70 text-[#FFD97D] hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    رفع صورة أخرى
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Collapsible Video Input Drawer */}
        {showVideoForm && (
          <div className="relative z-10 mt-5 rounded-2xl border border-[#D9A74A]/60 bg-[#05271D]/95 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#FFD97D] inline-flex items-center gap-1.5">
                <Link2 className="w-4 h-4" />
                أضيفي رابط يوتيوب أو ارفعي فيديو قصير من جهازك
              </p>
              <button
                type="button"
                onClick={() => setShowVideoForm(false)}
                className="p-1 rounded text-white/70 hover:text-white cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                dir="ltr"
                value={videoInput}
                onChange={(e) => setVideoInput(e.target.value)}
                placeholder="https://youtu.be/... أو رابط MP4 مباشر"
                className="flex-1 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs text-white placeholder:text-white/50 outline-none focus:border-[#FFD97D]"
              />
              <button
                type="button"
                onClick={handleSaveVideoLink}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FFD97D] text-[#063024] hover:bg-white cursor-pointer whitespace-nowrap"
              >
                عرض الفيديو
              </button>
              <input
                ref={videoFileRef}
                type="file"
                accept="video/*"
                onChange={handleUploadLocalVideo}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => videoFileRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border border-[#D9A74A]/70 text-[#FFD97D] hover:bg-white/10 cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                رفع من الجهاز
              </button>
            </div>
            <p className="text-[11px] text-[#CDE5DD]">
              ملاحظة: رابط يوتيوب يُحفظ تلقائيًا ويعمل في كل مرة تفتحين فيها الصفحة.
            </p>
          </div>
        )}

        {/* Active Video Player (compact centered frame) */}
        {hasVideo && (
          <div className="relative z-10 mt-5 rounded-2xl overflow-hidden border-2 border-[#D9A74A]/75 bg-black shadow-lg aspect-video w-full max-w-sm sm:max-w-md mx-auto">
            {localVideoObjectUrl ? (
              <video
                src={localVideoObjectUrl}
                controls
                playsInline
                className="w-full h-full object-contain"
              />
            ) : youtubeEmbed ? (
              <iframe
                src={youtubeEmbed}
                title="الفيديو التعريفي لمنصة رحلة نحو الإتقان"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : (
              <video
                src={videoUrl}
                controls
                playsInline
                className="w-full h-full object-contain"
              />
            )}
          </div>
        )}
      </div>

      {/* Interactive Pillars & Linked Initiative Goals */}
      <div className="bg-[#063024] px-5 sm:px-8 py-5 space-y-4 border-t border-[#D9A74A]/35">
        <div className="space-y-3">
          <p className="text-xs font-bold text-[#FFD97D] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            محاور رؤية المملكة 2030 — اضغطي على أي محور لمعرفة أهداف المبادرة التي يحققها
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              const isSelected = activePillar === pillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setActivePillar(pillar.id)}
                  aria-expanded={isSelected}
                  className={`text-right rounded-2xl border px-4 py-3.5 flex items-center justify-between gap-3 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#FFD97D] bg-[#D9A74A]/20 shadow-sm'
                      : 'border-[#D9A74A]/35 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#FFD97D] text-[#063024]'
                          : 'bg-[#D9A74A]/20 text-[#FFD97D]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-white">{pillar.title}</h3>
                      <p className="text-[11px] text-[#CDE5DD] leading-relaxed mt-0.5">
                        {pillar.subtitle}
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#FFD97D] shrink-0 transition-transform ${
                      isSelected ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Expanded Goals Panel for Selected Pillar */}
          <div className="rounded-2xl border border-[#FFD97D]/45 bg-white/8 p-4 sm:p-5 space-y-2.5">
            <h4 className="text-sm font-extrabold text-[#FFD97D] inline-flex items-center gap-2">
              <Target className="w-4 h-4" />
              الأهداف التي تحققها مبادرة «رحلة نحو الإتقان» في محور ({selectedPillar.title}):
            </h4>
            <ul className="space-y-2">
              {selectedPillar.initiativeGoals.map((goal) => (
                <li
                  key={goal}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-[#EDF8F4] leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#FFD97D] shrink-0 mt-0.5" />
                  <span>{goal}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <p className="text-xs font-bold text-[#FFD97D] inline-flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5" />
            أهداف الرؤية في التعليم والعلوم
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {EDUCATION_GOALS.map((goal, idx) => (
              <div
                key={goal}
                className="rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#E8F5F0] leading-relaxed"
              >
                <span className="font-extrabold text-[#FFD97D] tabular-nums shrink-0">
                  {['١', '٢', '٣', '٤'][idx]}.
                </span>
                <span>{goal}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
