import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Play, RotateCcw, Search, XCircle } from 'lucide-react';
import {
  QUESTIONS,
  REVISION_ITEMS,
  SUBJECTS,
  getSubjectBySkill,
  getSubjectMeta,
} from '../../data';
import type { MockExamAttempt, Question, StudentRecord, SubjectId, TabId } from '../../types';
import { SubjectBar } from '../SubjectBar';

interface TahsiliBagViewProps {
  student: StudentRecord | null;
  subject: SubjectId;
  onSelectSubject: (id: SubjectId) => void;
  onRecordMock: (attempt: MockExamAttempt) => void;
  onNavigate: (tab: TabId) => void;
}

export function TahsiliBagView({
  student,
  subject,
  onSelectSubject,
  onRecordMock,
  onNavigate,
}: TahsiliBagViewProps) {
  const [mode, setMode] = useState<'rev' | 'mock'>('rev');
  const [query, setQuery] = useState('');
  const [mockScope, setMockScope] = useState<SubjectId | 'all'>('all');
  const [mockCount, setMockCount] = useState<number>(10);
  const [examQuestions, setExamQuestions] = useState<Question[] | null>(null);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [examDone, setExamDone] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  useEffect(() => {
    if (!examQuestions || examDone) return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [examQuestions, examDone]);

  const filteredRev = useMemo(() => {
    const q = query.trim().toLowerCase();
    return REVISION_ITEMS.filter((item) => {
      if (item.subject !== subject) return false;
      if (!q) return true;
      return (
        item.topic.toLowerCase().includes(q) ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
      );
    });
  }, [subject, query]);

  const startMockExam = () => {
    const pool =
      mockScope === 'all'
        ? QUESTIONS
        : QUESTIONS.filter((q) => getSubjectBySkill(q.sk) === mockScope);
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, mockCount);
    setExamQuestions(shuffled);
    setExamAnswers({});
    setExamDone(false);
    setElapsedSec(0);
  };

  const finishMockExam = () => {
    if (!examQuestions) return;
    let score = 0;
    for (const q of examQuestions) {
      if (examAnswers[q.id] === q.a) score++;
    }
    const percent = Math.round((score / examQuestions.length) * 100);
    setExamDone(true);
    if (student) {
      onRecordMock({
        id: `mk-${Date.now()}`,
        subject: mockScope,
        date: new Date().toLocaleDateString('ar-SA'),
        score,
        total: examQuestions.length,
        percent,
        durationSec: elapsedSec,
      });
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] pb-3">
        <button
          type="button"
          onClick={() => setMode('rev')}
          className={`px-4 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
            mode === 'rev'
              ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
              : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)]'
          }`}
        >
          مراجعة سريعة للتحصيلي ({REVISION_ITEMS.length})
        </button>
        <button
          type="button"
          onClick={() => setMode('mock')}
          className={`px-4 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
            mode === 'mock'
              ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
              : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)]'
          }`}
        >
          اختبار محاكي مؤقت
        </button>
      </div>

      {mode === 'rev' ? (
        <div className="space-y-4">
          <SubjectBar active={subject} onSelect={onSelectSubject} />

          <div className="relative">
            <Search className="w-4 h-4 text-[var(--muted)] absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحثي في أسئلة التحصيلي..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pr-10 pl-4 py-2.5 text-sm text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
            />
          </div>

          {filteredRev.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--muted)]">
              لا توجد أسئلة مراجعة مطابقة لـ {getSubjectMeta(subject).name}.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRev.map((item, idx) => (
                <div
                  key={`${item.topic}-${idx}`}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2"
                >
                  <p className="text-xs text-[var(--accent)] font-bold">{item.topic}</p>
                  <h4 className="text-sm font-bold text-[var(--ink)] leading-relaxed">
                    {item.question}
                  </h4>
                  <p className="text-sm text-[var(--muted)] pt-2 border-t border-[var(--border)] leading-relaxed">
                    <strong className="text-[var(--success)]">الجواب: </strong>
                    {item.answer}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {!examQuestions ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
              <div className="space-y-1">
                <h3 className="text-xl font-bold text-[var(--ink)]">ابدئي اختبارًا محاكيًا للتحصيلي</h3>
                <p className="text-sm text-[var(--muted)]">
                  تُختار الأسئلة عشوائيًا مع مؤقت زمني وحفظ نتيجتك في سجلك.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-bold text-[var(--ink)]">نطاق الاختبار</label>
                  <select
                    value={mockScope}
                    onChange={(e) => setMockScope(e.target.value as SubjectId | 'all')}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)]"
                  >
                    <option value="all">شامل جميع المواد</option>
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-bold text-[var(--ink)]">عدد الأسئلة</label>
                  <select
                    value={mockCount}
                    onChange={(e) => setMockCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)]"
                  >
                    <option value={5}>٥ أسئلة (سريع)</option>
                    <option value={10}>١٠ أسئلة</option>
                    <option value={20}>٢٠ سؤالًا</option>
                    <option value={30}>٣٠ سؤالًا (شامل)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={startMockExam}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  بدء الاختبار الآن
                </button>
                {!student && (
                  <button
                    type="button"
                    onClick={() => onNavigate('reg')}
                    className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    سجّلي دخولك لحفظ النتيجة
                  </button>
                )}
              </div>

              {student && student.mk.length > 0 && (
                <div className="pt-4 border-t border-[var(--border)] space-y-2">
                  <h4 className="text-sm font-bold text-[var(--ink)]">سجل محاولاتك السابقة</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-xs text-[var(--muted)]">
                          <th className="py-2 text-right font-semibold">التاريخ</th>
                          <th className="py-2 text-right font-semibold">المادة</th>
                          <th className="py-2 text-right font-semibold">النتيجة</th>
                          <th className="py-2 text-right font-semibold">الزمن</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] tabular-nums">
                        {student.mk.map((a) => (
                          <tr key={a.id}>
                            <td className="py-2">{a.date}</td>
                            <td className="py-2">
                              {a.subject === 'all' ? 'شامل' : getSubjectMeta(a.subject).name}
                            </td>
                            <td className="py-2 font-bold text-[var(--primary)]">
                              {a.score}/{a.total} ({a.percent}٪)
                            </td>
                            <td className="py-2 text-[var(--muted)]">{formatTimer(a.durationSec)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-3 sticky top-2 z-20 shadow-sm">
                <div className="flex items-center gap-3 text-sm font-bold tabular-nums">
                  <Clock className="w-4 h-4 text-[var(--accent)]" />
                  <span>{formatTimer(elapsedSec)}</span>
                  <span className="text-[var(--muted)]">·</span>
                  <span>
                    أجبتِ عن {Object.keys(examAnswers).length} من {examQuestions.length}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {!examDone ? (
                    <button
                      type="button"
                      onClick={finishMockExam}
                      className="px-4 py-1.5 rounded-lg text-sm font-bold bg-[var(--success)] text-white cursor-pointer"
                    >
                      إنهاء والتصحيح
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setExamQuestions(null)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      اختبار جديد
                    </button>
                  )}
                </div>
              </div>

              {examDone && (
                <div className="rounded-2xl border border-[var(--success)]/40 bg-[var(--success)]/10 p-5 text-center space-y-1">
                  <h3 className="text-xl font-bold text-[var(--ink)] tabular-nums">
                    درجتك:{' '}
                    {examQuestions.filter((q) => examAnswers[q.id] === q.a).length} /{' '}
                    {examQuestions.length} (
                    {Math.round(
                      (examQuestions.filter((q) => examAnswers[q.id] === q.a).length /
                        examQuestions.length) *
                        100,
                    )}
                    ٪)
                  </h3>
                  <p className="text-sm text-[var(--muted)] tabular-nums">
                    الوقت المستغرق: {formatTimer(elapsedSec)}
                  </p>
                </div>
              )}

              <div className="space-y-3">
                {examQuestions.map((q, idx) => {
                  const pick = examAnswers[q.id];
                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
                    >
                      <p className="text-sm font-bold text-[var(--ink)]">
                        <span className="text-[var(--accent)] tabular-nums ml-1">{idx + 1}.</span>
                        {q.t}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.o.map((opt, oi) => {
                          let cls =
                            pick === oi
                              ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-ink)] font-bold'
                              : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]';
                          if (examDone) {
                            if (oi === q.a) {
                              cls = 'border-[var(--success)] bg-[var(--success)] text-white font-bold';
                            } else if (pick === oi && oi !== q.a) {
                              cls = 'border-[var(--danger)] bg-[var(--danger)] text-white font-bold';
                            } else {
                              cls = 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] opacity-70';
                            }
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={examDone}
                              onClick={() =>
                                setExamAnswers((prev) => ({ ...prev, [q.id]: oi }))
                              }
                              className={`text-right px-4 py-2 rounded-xl border text-sm cursor-pointer disabled:cursor-default transition-colors ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {examDone && (
                        <div className="flex items-start gap-2 text-xs text-[var(--muted)]">
                          {pick === q.a ? (
                            <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-[var(--danger)] shrink-0" />
                          )}
                          <span>
                            {q.x ? q.x : `الإجابة الصحيحة: ${q.o[q.a]}`}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
