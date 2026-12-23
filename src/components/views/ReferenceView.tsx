import { BookOpen } from 'lucide-react';
import { REFERENCES, getSubjectMeta } from '../../data';
import type { SubjectId } from '../../types';
import { FolderCard } from '../FolderCard';
import { SubjectBar } from '../SubjectBar';

interface ReferenceViewProps {
  subject: SubjectId;
  onSelectSubject: (id: SubjectId) => void;
}

export function ReferenceView({ subject, onSelectSubject }: ReferenceViewProps) {
  const meta = getSubjectMeta(subject);
  const cards = REFERENCES[subject] ?? [];

  return (
    <div className="space-y-5">
      <SubjectBar active={subject} onSelect={onSelectSubject} />

      <div className="space-y-4">
        {cards.map(([title, html], idx) => (
          <article
            key={`${subject}-${idx}`}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3"
          >
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[var(--accent)]" />
              <h3 className="text-lg font-bold text-[var(--primary)]">{title}</h3>
            </div>
            <div
              className="text-sm text-[var(--ink)] leading-loose space-y-2.5 [&_p]:mb-2 [&_b]:text-[var(--primary)]"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </article>
        ))}

        {cards.length === 0 && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--muted)]">
            لا توجد ملخصات مضافة حاليًا لمادة {meta.name}.
          </div>
        )}
      </div>

      <FolderCard />
    </div>
  );
}
