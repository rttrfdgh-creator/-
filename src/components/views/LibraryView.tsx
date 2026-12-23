import { ExternalLink, PlayCircle } from 'lucide-react';
import { SKILLS, VIDEO_LINKS, getSubjectMeta } from '../../data';
import type { SubjectId } from '../../types';
import { FolderCard } from '../FolderCard';
import { SubjectBar } from '../SubjectBar';

interface LibraryViewProps {
  subject: SubjectId;
  onSelectSubject: (id: SubjectId) => void;
}

export function LibraryView({ subject, onSelectSubject }: LibraryViewProps) {
  const meta = getSubjectMeta(subject);

  const stageVideos = meta.skillIndices.map((idx) => {
    const existing = VIDEO_LINKS.find((v) => v.sk === idx);
    const label = SKILLS[idx] ?? `مرحلة ${idx + 1}`;
    const url =
      existing?.url ??
      `https://www.youtube.com/results?search_query=${encodeURIComponent(`شرح ${label}`)}`;
    return { skillIndex: idx, title: label, url };
  });

  return (
    <div className="space-y-5">
      <SubjectBar active={subject} onSelect={onSelectSubject} />

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--ink)]">مكتبتي العلمية — {meta.name}</h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            روابط شروحات مرئية منظمة حسب كل مرحلة دراسية
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {stageVideos.map((v) => (
            <a
              key={v.skillIndex}
              href={v.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 hover:border-[var(--accent)] hover:bg-[var(--surface-alt)] transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <PlayCircle className="w-5 h-5 text-[var(--accent)] shrink-0" />
                <span className="text-sm font-bold text-[var(--ink)] truncate">{v.title}</span>
              </div>
              <ExternalLink className="w-4 h-4 text-[var(--muted)] shrink-0" />
            </a>
          ))}
        </div>
      </div>

      <FolderCard />
    </div>
  );
}
