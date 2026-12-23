import { SUBJECTS } from '../data';
import type { SubjectId } from '../types';

interface SubjectBarProps {
  active: SubjectId;
  onSelect: (id: SubjectId) => void;
}

export function SubjectBar({ active, onSelect }: SubjectBarProps) {
  return (
    <div
      className="no-print flex flex-wrap items-center gap-2 mb-5"
      role="tablist"
      aria-label="اختيار المادة العلمية"
    >
      {SUBJECTS.map((s) => {
        const isOn = s.id === active;
        return (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={isOn}
            onClick={() => onSelect(s.id)}
            className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              isOn
                ? 'bg-[var(--primary)] text-[var(--primary-ink)] border-[var(--primary)] shadow-sm'
                : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--border)] hover:bg-[var(--surface-alt)]'
            }`}
          >
            {s.name}
          </button>
        );
      })}
    </div>
  );
}
