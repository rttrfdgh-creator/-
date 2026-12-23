import rawPlatform from './platformData.json';
import raw3D from './science3dData.json';
import { EXTRA_FLASHCARDS } from './extraFlashcards';
import type {
  FlashcardItem,
  PeriodicElement,
  PlanChapter,
  Question,
  RevisionItem,
  Science3DModel,
  SubjectId,
  SubjectMeta,
  VideoLink,
} from '../types';

export const PASS_THRESHOLD = rawPlatform.PASS ?? 0.8;

export const SKILLS: string[] = rawPlatform.SK;

export const SUBJECTS: SubjectMeta[] = (rawPlatform.SUB as [SubjectId, string, string, number[]][]).map(
  ([id, name, icon, skillIndices]) => ({ id, name, icon, skillIndices }),
);

export const QUESTIONS: Question[] = rawPlatform.questions as Question[];

export const VIDEO_LINKS: VideoLink[] = rawPlatform.vids as VideoLink[];

export const FOLDER_URL: string = rawPlatform.FOLDER;
export const BIO_PLAN_FOLDER_URL: string = rawPlatform.PFOLD;

export const IDEAS: Record<SubjectId, string[]> = rawPlatform.IDEAS as Record<SubjectId, string[]>;

export const REFERENCES: Record<SubjectId, Array<[string, string]>> = rawPlatform.REF as Record<
  SubjectId,
  Array<[string, string]>
>;

export const PLAN_CHAPTERS: PlanChapter[] = (rawPlatform.PLAN as [string, string, [string, string][]][]).map(
  ([chapter, objective, links]) => ({
    chapter,
    objective,
    links: links.map(([url, label]) => ({ url, label })),
  }),
);

export const REVISION_ITEMS: RevisionItem[] = (rawPlatform.REV as [SubjectId, string, string, string][]).map(
  ([subject, topic, question, answer]) => ({ subject, topic, question, answer }),
);

export function getSubjectBySkill(skillIndex: number): SubjectId {
  const found = SUBJECTS.find((s) => s.skillIndices.includes(skillIndex));
  return found ? found.id : 'bio';
}

export function getSubjectMeta(id: SubjectId): SubjectMeta {
  return SUBJECTS.find((s) => s.id === id) ?? SUBJECTS[0];
}

export const FLASHCARDS: FlashcardItem[] = [
  ...(rawPlatform.CARDS as [SubjectId, string, string][]).map(([subject, front, back], idx) => ({
    id: `card-${idx}`,
    subject,
    front,
    back,
  })),
  ...(rawPlatform.FACTS as [string, string, string][]).map(([skillStr, front, back], idx) => ({
    id: `fact-${idx}`,
    subject: getSubjectBySkill(Number(skillStr)),
    front,
    back,
  })),
  ...EXTRA_FLASHCARDS,
];

export const SCIENCE_3D_MODELS: Science3DModel[] = raw3D.MODELS as Science3DModel[];

export const ELEMENTS: PeriodicElement[] = (raw3D.EL as { s: string; n: string; m: number }[]).map(
  (el, idx) => ({
    z: idx + 1,
    s: el.s,
    n: el.n,
    m: el.m,
  }),
);

export const ELEMENT_DETAILS: Record<string, { where: string; uses: string }> =
  raw3D.OC_MAP as Record<string, { where: string; uses: string }>;

export function getElementOccurrence(el: PeriodicElement): { where: string; uses: string } {
  const found = ELEMENT_DETAILS[el.s];
  if (found) return found;
  if (el.z > 103) {
    return {
      where: 'عنصر صناعي مشع يُحضَّر في المختبرات بالتفاعلات النووية.',
      uses: 'أبحاث الفيزياء النووية واكتشاف خصائص العناصر فائقة الثقل.',
    };
  }
  if (el.z > 88) {
    return {
      where: 'عنصر مشع يوجد بكميات ضئيلة في خامات اليورانيوم أو يُحضَّر صناعيًا.',
      uses: 'التطبيقات النووية والطبية والأبحاث العلمية المتخصصة.',
    };
  }
  if (el.z > 56 && el.z < 72) {
    return {
      where: 'من الفلزات الأرضية النادرة في معدن المونازيت.',
      uses: 'المغناطيسات القوية، الليزر، الشاشات، والتقنيات الحديثة.',
    };
  }
  return {
    where: 'يوجد متحدًا مع غيره في معادن وخامات القشرة الأرضية.',
    uses: 'تطبيقات صناعية وتقنية وهندسية متنوعة.',
  };
}

export function getElementShells(z: number): number[] {
  const caps = [2, 8, 18, 32, 32, 18, 8];
  const out: number[] = [];
  let rem = z;
  for (let i = 0; i < caps.length && rem > 0; i++) {
    const take = Math.min(rem, caps[i]);
    out.push(take);
    rem -= take;
  }
  return out;
}

export function getElementGridPos(z: number): [number, number] {
  if (z === 1) return [0, 0];
  if (z === 2) return [0, 17];
  if (z <= 4) return [1, z - 3];
  if (z <= 10) return [1, z + 7];
  if (z <= 12) return [2, z - 11];
  if (z <= 18) return [2, z - 1];
  if (z <= 36) return [3, z - 19];
  if (z <= 54) return [4, z - 37];
  if (z <= 56) return [5, z - 55];
  if (z <= 71) return [7, z - 54];
  if (z <= 86) return [5, z - 69];
  if (z <= 88) return [6, z - 87];
  if (z <= 103) return [8, z - 86];
  return [6, z - 101];
}

export function getElementCategory(z: number): { label: string; color: string } {
  if ([2, 10, 18, 36, 54, 86, 118].includes(z)) {
    return { label: 'غاز نبيل', color: '#7E57C2' };
  }
  if ([3, 11, 19, 37, 55, 87].includes(z)) {
    return { label: 'فلز قلوي', color: '#D3546A' };
  }
  if ([4, 12, 20, 38, 56, 88].includes(z)) {
    return { label: 'فلز قلوي أرضي', color: '#D9822B' };
  }
  if ([9, 17, 35, 53, 85, 117].includes(z)) {
    return { label: 'هالوجين', color: '#2E8B6A' };
  }
  if (z > 56 && z < 72) {
    return { label: 'لانثانيد', color: '#B85D82' };
  }
  if (z > 88 && z < 104) {
    return { label: 'أكتينيد', color: '#9E4B7B' };
  }
  if ([5, 14, 32, 33, 51, 52, 84].includes(z)) {
    return { label: 'شبه فلز', color: '#2B8A9E' };
  }
  if ([1, 6, 7, 8, 15, 16, 34].includes(z)) {
    return { label: 'لافلز', color: '#3B7DD8' };
  }
  if ([13, 31, 49, 50, 81, 82, 83, 113, 114, 115, 116].includes(z)) {
    return { label: 'فلز بعد انتقالي', color: '#5D7A8C' };
  }
  return { label: 'فلز انتقالي', color: '#8C6239' };
}

export function getElementState(z: number): string {
  if (z > 103) return 'مشع صناعي';
  if ([1, 2, 7, 8, 9, 10, 17, 18, 36, 54, 86].includes(z)) return 'غاز';
  if ([35, 80].includes(z)) return 'سائل';
  return 'صلب';
}

export function getElementPeriod(z: number): number {
  if (z < 3) return 1;
  if (z < 11) return 2;
  if (z < 19) return 3;
  if (z < 37) return 4;
  if (z < 55) return 5;
  if (z < 87) return 6;
  return 7;
}

export function computeSkillStats(
  skillIndex: number,
  answers: Record<string, number>,
): { skillIndex: number; name: string; done: number; total: number; correct: number; ratio: number } {
  const qs = QUESTIONS.filter((q) => q.sk === skillIndex);
  let done = 0;
  let correct = 0;
  for (const q of qs) {
    if (answers[String(q.id)] !== undefined) {
      done++;
      if (answers[String(q.id)] === q.a) correct++;
    }
  }
  return {
    skillIndex,
    name: SKILLS[skillIndex] ?? `مرحلة ${skillIndex + 1}`,
    done,
    total: qs.length,
    correct,
    ratio: done > 0 ? correct / done : 0,
  };
}

export function computeSubjectStats(subjectId: SubjectId, answers: Record<string, number>) {
  const meta = getSubjectMeta(subjectId);
  const skills = meta.skillIndices
    .map((idx) => computeSkillStats(idx, answers))
    .filter((s) => s.total > 0);
  const total = skills.reduce((a, s) => a + s.total, 0);
  const done = skills.reduce((a, s) => a + s.done, 0);
  const correct = skills.reduce((a, s) => a + s.correct, 0);
  const mastery = done > 0 ? correct / done : 0;
  const completion = total > 0 ? done / total : 0;
  return { meta, skills, total, done, correct, mastery, completion, isComplete: total > 0 && done === total };
}

export function computeOverallStats(answers: Record<string, number>) {
  const total = QUESTIONS.length;
  let done = 0;
  let correct = 0;
  for (const q of QUESTIONS) {
    const v = answers[String(q.id)];
    if (v !== undefined) {
      done++;
      if (v === q.a) correct++;
    }
  }
  return {
    total,
    done,
    correct,
    completion: total > 0 ? done / total : 0,
    mastery: done > 0 ? correct / done : 0,
  };
}

export function formatPct(val: number): string {
  return `${Math.round(val * 100)}٪`;
}

export function formatArabicNumber(val: number): string {
  return `${Math.round(val)}٪`;
}
