import { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { getSubjectMeta } from '../../data';
import type { SubjectId } from '../../types';
import { SubjectBar } from '../SubjectBar';

interface VirtualLabViewProps {
  subject: SubjectId;
  onSelectSubject: (id: SubjectId) => void;
}

export function VirtualLabView({ subject, onSelectSubject }: VirtualLabViewProps) {
  const [expIdx, setExpIdx] = useState(0);

  // Chemistry
  const [baseVol, setBaseVol] = useState(15);
  const [pressure, setPressure] = useState(2);

  // Physics
  const [voltage, setVoltage] = useState(9);
  const [resistance, setResistance] = useState(6);
  const [projSpeed, setProjSpeed] = useState(22);
  const [projAngle, setProjAngle] = useState(45);

  // Biology
  const [temp, setTemp] = useState(37);
  const [parent1, setParent1] = useState<'YY' | 'Yy' | 'yy'>('Yy');
  const [parent2, setParent2] = useState<'YY' | 'Yy' | 'yy'>('Yy');

  // Ecology
  const [growthRate, setGrowthRate] = useState(0.5);
  const [capacity, setCapacity] = useState(100);
  const [prodEnergy, setProdEnergy] = useState(10000);

  const tabsBySubject: Record<SubjectId, string[]> = {
    chem: ['معايرة حمض بقاعدة', 'قانون بويل'],
    phys: ['قانون أوم', 'المقذوفات'],
    bio: ['الإنزيم والحرارة', 'مربع بانيت'],
    eco: ['نمو الجماعة', 'هرم الطاقة'],
  };

  const activeTabs = tabsBySubject[subject];
  const idx = Math.min(expIdx, activeTabs.length - 1);

  return (
    <div className="space-y-5">
      <SubjectBar
        active={subject}
        onSelect={(id) => {
          onSelectSubject(id);
          setExpIdx(0);
        }}
      />

      <div className="flex flex-wrap gap-2">
        {activeTabs.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setExpIdx(i)}
            className={`px-4 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
              idx === i
                ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
                : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)] hover:bg-[var(--surface-alt)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-[var(--accent)]" />
          <h2 className="text-xl font-bold text-[var(--ink)]">
            مختبر {getSubjectMeta(subject).name}: {activeTabs[idx]}
          </h2>
        </div>

        {/* CHEM 0: Titration */}
        {subject === 'chem' && idx === 0 && (() => {
          const ph = Math.max(1, Math.min(13, 1 + 12 / (1 + Math.exp(-0.55 * (baseVol - 25)))));
          const color = ph < 6.5 ? '#E15A64' : ph > 7.5 ? '#3A8DDE' : '#2E8B6A';
          const status = ph < 6.5 ? 'محلول حمضي' : ph > 7.5 ? 'محلول قاعدي' : 'نقطة التعادل';
          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="space-y-4">
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  أضيفي قاعدة NaOH إلى ٢٥ مل من حمض HCl وراقبي تغير الرقم الهيدروجيني pH ولون المحلول عند نقطة التعادل.
                </p>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm font-bold tabular-nums">
                    <span>حجم القاعدة المضافة (mL)</span>
                    <span>{baseVol} mL</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    step={1}
                    value={baseVol}
                    onChange={(e) => setBaseVol(Number(e.target.value))}
                    className="w-full accent-[var(--primary)]"
                  />
                </div>
                <div className="rounded-xl bg-[var(--surface-alt)] p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[var(--muted)]">الحالة الكيميائية</p>
                    <p className="text-base font-bold text-[var(--ink)]">{status}</p>
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums" style={{ color }}>
                    pH = {ph.toFixed(2)}
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-center gap-3">
                <svg viewBox="0 0 280 200" className="w-full max-w-sm rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3">
                  {/* Flask */}
                  <path d="M115 24h50v42l44 92a14 14 0 0 1-13 20H84a14 14 0 0 1-13-20l44-92Z" fill="none" stroke="var(--ink)" strokeWidth="2.5" />
                  <path
                    d={`M${95 - Math.min(20, baseVol * 0.4)} ${160 - baseVol * 0.9} L${185 + Math.min(20, baseVol * 0.4)} ${160 - baseVol * 0.9} L204 166a10 10 0 0 1-9 10H85a10 10 0 0 1-9-10Z`}
                    fill={color}
                    opacity="0.82"
                  />
                  {/* pH scale */}
                  <rect x="20" y="184" width="240" height="8" rx="4" fill="url(#phGrad)" />
                  <defs>
                    <linearGradient id="phGrad" x1="0" x2="1">
                      <stop offset="0%" stopColor="#E15A64" />
                      <stop offset="50%" stopColor="#2E8B6A" />
                      <stop offset="100%" stopColor="#3A8DDE" />
                    </linearGradient>
                  </defs>
                  <circle cx={20 + ((ph - 1) / 12) * 240} cy="188" r="6" fill="var(--ink)" stroke="#fff" strokeWidth="2" />
                </svg>
              </div>
            </div>
          );
        })()}

        {/* CHEM 1: Boyle's Law */}
        {subject === 'chem' && idx === 1 && (() => {
          const volume = 4 / pressure;
          const pts = Array.from({ length: 15 }, (_, i) => {
            const p = 1 + i * 0.5;
            const v = 4 / p;
            return `${36 + (p / 8.5) * 260},${165 - (v / 4.2) * 135}`;
          }).join(' ');
          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="space-y-4">
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  عند ثبات درجة الحرارة يتناسب حجم الغاز عكسيًا مع ضغطه (قانون بويل: P₁V₁ = P₂V₂). حجم الغاز عند 1 atm هو 4 L.
                </p>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm font-bold tabular-nums">
                    <span>الضغط P (atm)</span>
                    <span>{pressure.toFixed(1)} atm</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    step={0.5}
                    value={pressure}
                    onChange={(e) => setPressure(Number(e.target.value))}
                    className="w-full accent-[var(--primary)]"
                  />
                </div>
                <div className="rounded-xl bg-[var(--surface-alt)] p-4 flex items-center justify-between tabular-nums">
                  <span className="text-sm text-[var(--muted)]">الحجم V = 4 ÷ {pressure.toFixed(1)}</span>
                  <span className="text-2xl font-extrabold text-[var(--primary)]">{volume.toFixed(2)} L</span>
                </div>
              </div>
              <svg viewBox="0 0 320 190" className="w-full rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                <line x1="36" y1="20" x2="36" y2="165" stroke="var(--muted)" strokeWidth="1.5" />
                <line x1="36" y1="165" x2="300" y2="165" stroke="var(--muted)" strokeWidth="1.5" />
                <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="3" />
                <circle
                  cx={36 + (pressure / 8.5) * 260}
                  cy={165 - (volume / 4.2) * 135}
                  r="7"
                  fill="var(--primary)"
                  stroke="#fff"
                  strokeWidth="2"
                />
                <text x="165" y="184" fontSize="11" fill="var(--muted)" textAnchor="middle">الضغط (atm)</text>
                <text x="18" y="95" fontSize="11" fill="var(--muted)" textAnchor="middle" transform="rotate(-90 18 95)">الحجم (L)</text>
              </svg>
            </div>
          );
        })()}

        {/* PHYS 0: Ohm's Law */}
        {subject === 'phys' && idx === 0 && (() => {
          const current = voltage / resistance;
          const power = voltage * current;
          const glow = Math.min(1, current / 3);
          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="space-y-4">
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  غيّري فرق الجهد والمقاومة وراقبي شدة التيار الكهربائي وسطوع المصباح وفق قانون أوم (I = V ÷ R).
                </p>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm font-bold tabular-nums">
                    <span>الجهد V (فولت)</span>
                    <span>{voltage} V</span>
                  </div>
                  <input type="range" min={1} max={24} step={1} value={voltage} onChange={(e) => setVoltage(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm font-bold tabular-nums">
                    <span>المقاومة R (أوم)</span>
                    <span>{resistance} Ω</span>
                  </div>
                  <input type="range" min={1} max={20} step={1} value={resistance} onChange={(e) => setResistance(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
                </div>
                <div className="grid grid-cols-2 gap-3 tabular-nums">
                  <div className="rounded-xl bg-[var(--surface-alt)] p-3 text-center">
                    <p className="text-xs text-[var(--muted)]">شدة التيار I</p>
                    <p className="text-xl font-extrabold text-[var(--primary)]">{current.toFixed(2)} A</p>
                  </div>
                  <div className="rounded-xl bg-[var(--surface-alt)] p-3 text-center">
                    <p className="text-xs text-[var(--muted)]">القدرة P</p>
                    <p className="text-xl font-extrabold text-[var(--accent)]">{power.toFixed(1)} W</p>
                  </div>
                </div>
              </div>
              <svg viewBox="0 0 300 180" className="w-full rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                <rect x="45" y="40" width="210" height="100" rx="10" fill="none" stroke="var(--ink)" strokeWidth="3" />
                <circle cx="150" cy="40" r="24" fill="#FFD166" opacity={0.15 + glow * 0.75} />
                <circle cx="150" cy="40" r="14" fill={current > 0.3 ? '#FFD166' : '#CBD5E1'} stroke="var(--ink)" strokeWidth="2" />
                <rect x="122" y="130" width="56" height="20" rx="4" fill="var(--primary)" />
                <text x="150" y="144" fontSize="11" fill="#fff" textAnchor="middle" fontWeight="bold">{resistance} Ω</text>
                <rect x="33" y="75" width="24" height="30" rx="4" fill="var(--accent)" />
                <text x="45" y="94" fontSize="10" fill="#fff" textAnchor="middle" fontWeight="bold">{voltage}V</text>
                <text x="150" y="96" fontSize="13" fill="var(--ink)" textAnchor="middle" fontWeight="bold">I = {current.toFixed(2)} A</text>
              </svg>
            </div>
          );
        })()}

        {/* PHYS 1: Projectiles */}
        {subject === 'phys' && idx === 1 && (() => {
          const rad = (projAngle * Math.PI) / 180;
          const g = 9.8;
          const range = (projSpeed * projSpeed * Math.sin(2 * rad)) / g;
          const maxH = (projSpeed * projSpeed * Math.sin(rad) ** 2) / (2 * g);
          const timeF = (2 * projSpeed * Math.sin(rad)) / g;
          const scaleX = 270 / Math.max(range, 80);
          const scaleY = 130 / Math.max(maxH, 40);
          const pts = Array.from({ length: 28 }, (_, i) => {
            const t = (i / 27) * timeF;
            const x = projSpeed * Math.cos(rad) * t;
            const y = projSpeed * Math.sin(rad) * t - 0.5 * g * t * t;
            return `${25 + x * scaleX},${160 - Math.max(0, y) * scaleY}`;
          }).join(' ');
          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="space-y-4">
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  عدّلي السرعة الابتدائية وزاوية الإطلاق وراقبي المدى الأفقي وأقصى ارتفاع يصل إليه المقذوف (g = 9.8 m/s²).
                </p>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm font-bold tabular-nums">
                    <span>السرعة الابتدائية (m/s)</span>
                    <span>{projSpeed} m/s</span>
                  </div>
                  <input type="range" min={5} max={40} step={1} value={projSpeed} onChange={(e) => setProjSpeed(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm font-bold tabular-nums">
                    <span>زاوية الإطلاق (°)</span>
                    <span>{projAngle}°</span>
                  </div>
                  <input type="range" min={10} max={80} step={1} value={projAngle} onChange={(e) => setProjAngle(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
                </div>
                <div className="grid grid-cols-3 gap-2 tabular-nums text-center">
                  <div className="rounded-xl bg-[var(--surface-alt)] p-2.5">
                    <p className="text-[11px] text-[var(--muted)]">المدى</p>
                    <p className="text-sm font-extrabold text-[var(--primary)]">{range.toFixed(1)} m</p>
                  </div>
                  <div className="rounded-xl bg-[var(--surface-alt)] p-2.5">
                    <p className="text-[11px] text-[var(--muted)]">أقصى ارتفاع</p>
                    <p className="text-sm font-extrabold text-[var(--accent)]">{maxH.toFixed(1)} m</p>
                  </div>
                  <div className="rounded-xl bg-[var(--surface-alt)] p-2.5">
                    <p className="text-[11px] text-[var(--muted)]">الزمن</p>
                    <p className="text-sm font-extrabold text-[var(--success)]">{timeF.toFixed(2)} s</p>
                  </div>
                </div>
              </div>
              <svg viewBox="0 0 320 185" className="w-full rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                <line x1="25" y1="160" x2="305" y2="160" stroke="var(--muted)" strokeWidth="1.5" />
                <line x1="25" y1="20" x2="25" y2="160" stroke="var(--muted)" strokeWidth="1.5" />
                <polyline points={pts} fill="none" stroke="var(--primary)" strokeWidth="3" strokeDasharray="5 3" />
                <circle cx={25 + range * scaleX} cy="160" r="6" fill="var(--accent)" />
              </svg>
            </div>
          );
        })()}

        {/* BIO 0: Enzyme & Temperature */}
        {subject === 'bio' && idx === 0 && (() => {
          const activity = Math.max(0, Math.min(100, 100 * Math.exp(-(((temp - 37) / 14) ** 2))));
          const pts = Array.from({ length: 29 }, (_, i) => {
            const t = i * 2.5;
            const a = 100 * Math.exp(-(((t - 37) / 14) ** 2));
            return `${30 + (t / 70) * 265},${160 - (a / 100) * 130}`;
          }).join(' ');
          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="space-y-4">
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  يبلغ نشاط معظم الإنزيمات الحيوية ذروته قرب ٣٧°م، ثم يتباطأ بشدة عند ارتفاع الحرارة بسبب تغير طبيعة البروتين.
                </p>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm font-bold tabular-nums">
                    <span>درجة الحرارة (°C)</span>
                    <span>{temp}°C</span>
                  </div>
                  <input type="range" min={0} max={70} step={1} value={temp} onChange={(e) => setTemp(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
                </div>
                <div className="rounded-xl bg-[var(--surface-alt)] p-4 flex items-center justify-between tabular-nums">
                  <span className="text-sm text-[var(--muted)]">
                    {temp >= 34 && temp <= 40 ? 'الدرجة المثلى للنشاط' : temp > 50 ? 'خطر تمسّخ الإنزيم' : 'نشاط منخفض'}
                  </span>
                  <span className="text-2xl font-extrabold text-[var(--success)]">{activity.toFixed(0)}٪</span>
                </div>
              </div>
              <svg viewBox="0 0 320 185" className="w-full rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                <line x1="30" y1="160" x2="300" y2="160" stroke="var(--muted)" strokeWidth="1.5" />
                <line x1="30" y1="20" x2="30" y2="160" stroke="var(--muted)" strokeWidth="1.5" />
                <polyline points={pts} fill="none" stroke="var(--success)" strokeWidth="3" />
                <circle cx={30 + (temp / 70) * 265} cy={160 - (activity / 100) * 130} r="7" fill="var(--primary)" stroke="#fff" strokeWidth="2" />
                <text x="165" y="179" fontSize="11" fill="var(--muted)" textAnchor="middle">درجة الحرارة (°C)</text>
              </svg>
            </div>
          );
        })()}

        {/* BIO 1: Punnett Square */}
        {subject === 'bio' && idx === 1 && (() => {
          const cells: string[] = [];
          let dominant = 0;
          for (const a of parent1) {
            for (const b of parent2) {
              const pair = [a, b].sort().join('');
              cells.push(pair);
              if (pair.includes('Y')) dominant++;
            }
          }
          const domPct = (dominant / 4) * 100;
          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="space-y-4">
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  اختاري التركيب الجيني للأبوين (الأليل Y سائد للأصفر على الأليل y المتنحي للأخضر) لمشاهدة النسب الوراثية للجيل الناتج.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-[var(--ink)]">الأب</label>
                    <select value={parent1} onChange={(e) => setParent1(e.target.value as 'YY' | 'Yy' | 'yy')} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
                      <option value="YY">YY (سائد نقي)</option>
                      <option value="Yy">Yy (هجين)</option>
                      <option value="yy">yy (متنحي)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-[var(--ink)]">الأم</label>
                    <select value={parent2} onChange={(e) => setParent2(e.target.value as 'YY' | 'Yy' | 'yy')} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
                      <option value="YY">YY (سائد نقي)</option>
                      <option value="Yy">Yy (هجين)</option>
                      <option value="yy">yy (متنحي)</option>
                    </select>
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--surface-alt)] p-4 flex justify-around text-center tabular-nums">
                  <div>
                    <p className="text-xs text-[var(--muted)]">صفة سائدة (Y)</p>
                    <p className="text-2xl font-extrabold text-[#B8860B]">{domPct}٪</p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--muted)]">صفة متنحية (yy)</p>
                    <p className="text-2xl font-extrabold text-[var(--success)]">{100 - domPct}٪</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto w-full text-center font-mono" dir="ltr">
                <div />
                <div className="p-2 font-bold text-[var(--primary)]">{parent2[0]}</div>
                <div className="p-2 font-bold text-[var(--primary)]">{parent2[1]}</div>

                <div className="p-2 flex items-center justify-center font-bold text-[var(--primary)]">{parent1[0]}</div>
                {[cells[0], cells[1]].map((c, i) => (
                  <div
                    key={i}
                    className={`rounded-xl border border-[var(--border)] p-5 text-lg font-extrabold ${
                      c.includes('Y') ? 'bg-[#FFF3BF] text-[#6B4E00]' : 'bg-[#D3F9D8] text-[#1B5E38]'
                    }`}
                  >
                    {c}
                  </div>
                ))}

                <div className="p-2 flex items-center justify-center font-bold text-[var(--primary)]">{parent1[1]}</div>
                {[cells[2], cells[3]].map((c, i) => (
                  <div
                    key={i + 2}
                    className={`rounded-xl border border-[var(--border)] p-5 text-lg font-extrabold ${
                      c.includes('Y') ? 'bg-[#FFF3BF] text-[#6B4E00]' : 'bg-[#D3F9D8] text-[#1B5E38]'
                    }`}
                  >
                    {c}
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* ECO 0: Population Growth */}
        {subject === 'eco' && idx === 0 && (() => {
          const n0 = 10;
          const pts = Array.from({ length: 26 }, (_, t) => {
            const nt = capacity / (1 + ((capacity - n0) / n0) * Math.exp(-growthRate * t));
            return `${30 + (t / 25) * 265},${160 - (nt / (capacity * 1.1)) * 135}`;
          }).join(' ');
          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="space-y-4">
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  يمثل النمو اللوجستي (منحنى S) نمو الجماعة الحيوية عند وجود قدرة استيعابية محددة للنظام البيئي.
                </p>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm font-bold tabular-nums">
                    <span>معدل النمو (r)</span>
                    <span>{growthRate.toFixed(2)}</span>
                  </div>
                  <input type="range" min={0.1} max={1.2} step={0.05} value={growthRate} onChange={(e) => setGrowthRate(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm font-bold tabular-nums">
                    <span>القدرة الاستيعابية (K)</span>
                    <span>{capacity} فرد</span>
                  </div>
                  <input type="range" min={40} max={250} step={10} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
                </div>
              </div>
              <svg viewBox="0 0 320 185" className="w-full rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                <line x1="30" y1="160" x2="300" y2="160" stroke="var(--muted)" strokeWidth="1.5" />
                <line x1="30" y1="20" x2="30" y2="160" stroke="var(--muted)" strokeWidth="1.5" />
                <line x1="30" y1={160 - (1 / 1.1) * 135} x2="300" y2={160 - (1 / 1.1) * 135} stroke="var(--danger)" strokeWidth="1.5" strokeDasharray="5 4" />
                <polyline points={pts} fill="none" stroke="var(--success)" strokeWidth="3" />
                <text x="296" y={155 - (1 / 1.1) * 135} fontSize="10" fill="var(--danger)" textAnchor="end">K = {capacity}</text>
              </svg>
            </div>
          );
        })()}

        {/* ECO 1: Energy Pyramid */}
        {subject === 'eco' && idx === 1 && (() => {
          const levels = [
            { name: 'مستهلكات ثالثية', factor: 0.001, width: '38%', color: '#B94A48' },
            { name: 'مستهلكات ثانوية', factor: 0.01, width: '56%', color: '#A8466F' },
            { name: 'مستهلكات أولية', factor: 0.1, width: '76%', color: '#6B2A5E' },
            { name: 'المنتجات', factor: 1, width: '100%', color: '#2E8B6A' },
          ];
          return (
            <div className="space-y-5">
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                وفق قاعدة ١٠٪ تنتقل نحو عُشر الطاقة فقط إلى المستوى الغذائي التالي، بينما يُفقد الباقي كحرارة وعمليات حيوية.
              </p>
              <div className="space-y-1.5 max-w-md">
                <div className="flex justify-between text-sm font-bold tabular-nums">
                  <span>طاقة المنتجات (kJ)</span>
                  <span>{prodEnergy.toLocaleString('en-US')} kJ</span>
                </div>
                <input type="range" min={1000} max={100000} step={1000} value={prodEnergy} onChange={(e) => setProdEnergy(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
              </div>
              <div className="flex flex-col items-center gap-2 pt-2">
                {levels.map((lv) => (
                  <div
                    key={lv.name}
                    className="rounded-xl py-3 px-4 text-white flex items-center justify-between text-sm font-bold transition-all"
                    style={{ width: lv.width, backgroundColor: lv.color }}
                  >
                    <span>{lv.name}</span>
                    <span className="tabular-nums">{(prodEnergy * lv.factor).toLocaleString('en-US')} kJ</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
