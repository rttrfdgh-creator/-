import { useEffect, useState } from 'react';
import { Check, Lightbulb, Save } from 'lucide-react';
import { IDEAS, getSubjectMeta } from '../../data';
import type { StudentRecord, SubjectId } from '../../types';
import { SubjectBar } from '../SubjectBar';

interface IdeasViewProps {
  student: StudentRecord | null;
  subject: SubjectId;
  onSelectSubject: (id: SubjectId) => void;
  onSaveNote: (subject: SubjectId, note: string) => void;
}

export function IdeasView({ student, subject, onSelectSubject, onSaveNote }: IdeasViewProps) {
  const meta = getSubjectMeta(subject);
  const ideas = IDEAS[subject] ?? [];
  const [note, setNote] = useState(student?.notes?.[subject] ?? '');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setNote(student?.notes?.[subject] ?? '');
    setSaved(false);
  }, [student, subject]);

  const handleSave = () => {
    onSaveNote(subject, note);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-5">
      <SubjectBar active={subject} onSelect={onSelectSubject} />

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-[var(--accent)]" />
          <h2 className="text-xl font-bold text-[var(--ink)]">أفكار وابتكار — {meta.name}</h2>
        </div>

        <ol className="space-y-3">
          {ideas.map((idea, idx) => (
            <li
              key={idx}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 flex items-start gap-3"
            >
              <span className="w-7 h-7 rounded-lg bg-[var(--primary)] text-[var(--primary-ink)] text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                {idx + 1}
              </span>
              <p className="text-sm text-[var(--ink)] leading-relaxed">{idea}</p>
            </li>
          ))}
        </ol>

        <div className="pt-4 border-t border-[var(--border)] space-y-2.5">
          <label htmlFor="idea-note" className="block text-sm font-bold text-[var(--ink)]">
            ملاحظات مشروعك العلمي
          </label>
          <textarea
            id="idea-note"
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={!student}
            placeholder={
              student
                ? 'دوّني فكرة مشروعك، الأدوات المطلوبة، والنتائج المتوقعة...'
                : 'سجّلي دخولك لحفظ ملاحظات مشروعك العلمي.'
            }
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-sm text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)] disabled:opacity-60"
          />
          {student && (
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 cursor-pointer"
            >
              {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {saved ? 'تم حفظ الملاحظات' : 'حفظ الملاحظات'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
