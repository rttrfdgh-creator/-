import { useMemo, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { FLASHCARDS, getSubjectMeta } from '../../data';
import type { StudentRecord, SubjectId } from '../../types';
import { SubjectBar } from '../SubjectBar';

interface FlashcardsViewProps {
  student: StudentRecord | null;
  subject: SubjectId;
  onSelectSubject: (id: SubjectId) => void;
  onMarkCard: (cardId: string, status: 'known' | 'review') => void;
}

export function FlashcardsView({
  student,
  subject,
  onSelectSubject,
  onMarkCard,
}: FlashcardsViewProps) {
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<'all' | 'review' | 'known'>('all');

  const subjectCards = useMemo(
    () => FLASHCARDS.filter((c) => c.subject === subject),
    [subject],
  );

  const visibleCards = useMemo(() => {
    if (!student || filter === 'all') return subjectCards;
    return subjectCards.filter((c) => student.kn[c.id] === filter);
  }, [subjectCards, student, filter]);

  const knownCount = useMemo(
    () => subjectCards.filter((c) => student?.kn[c.id] === 'known').length,
    [subjectCards, student],
  );

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-5">
      <SubjectBar active={subject} onSelect={onSelectSubject} />

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink)]">
            بطاقات الاستذكار — {getSubjectMeta(subject).name}
          </h2>
          <p className="text-xs text-[var(--muted)] tabular-nums mt-0.5">
            اضغطي على البطاقة لقلبها · تم إتقان {knownCount} من {subjectCards.length} بطاقة
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {(['all', 'review', 'known'] as const).map((f) => {
            const label = f === 'all' ? 'الكل' : f === 'review' ? 'للمراجعة' : 'متقنة';
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  filter === f
                    ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
                    : 'bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--border)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleCards.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
          لا توجد بطاقات ضمن هذا التصنيف حاليًا.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleCards.map((card) => {
            const isFlipped = !!flippedIds[card.id];
            const status = student?.kn[card.id];
            return (
              <div
                key={card.id}
                className={`flip-scene h-56 cursor-pointer ${isFlipped ? 'flipped' : ''}`}
                onClick={() => toggleFlip(card.id)}
              >
                <div className="flip-inner">
                  {/* Front */}
                  <div
                    className="flip-face rounded-2xl p-5 text-white flex flex-col items-center justify-center text-center gap-2 border border-[#D4789B]/60 shadow-md"
                    style={{
                      background: 'linear-gradient(145deg, #4A1942, #7E3A70)',
                    }}
                  >
                    <p className="text-base font-bold leading-relaxed">{card.front}</p>
                    <span className="text-xs text-[#F2B8CC]">اضغطي لعرض التعريف</span>
                    {status && (
                      <span className="text-[11px] font-semibold text-white/80">
                        {status === 'known' ? 'تم إتقانها' : 'تحتاج مراجعة'}
                      </span>
                    )}
                  </div>

                  {/* Back */}
                  <div
                    className="flip-face flip-back rounded-2xl p-5 text-[#4A1942] flex flex-col items-center justify-between text-center gap-2 border-2 border-[#4A1942] shadow-md"
                    style={{
                      background: 'linear-gradient(145deg, #F8DCE6, #E5A4BC)',
                    }}
                  >
                    <p className="text-sm font-bold leading-relaxed my-auto">{card.back}</p>
                    {student && (
                      <div
                        className="flex items-center gap-2 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onMarkCard(card.id, 'known')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-[#2E8B6A] text-white cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          أعرفها
                        </button>
                        <button
                          type="button"
                          onClick={() => onMarkCard(card.id, 'review')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-[#4A1942] text-white cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          راجعيها
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
