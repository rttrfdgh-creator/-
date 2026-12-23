export type SubjectId = 'chem' | 'phys' | 'bio' | 'eco';

export type TabId =
  | 'home'
  | 'reg'
  | 'ex'
  | 'bag'
  | 'plan'
  | 'me'
  | 'vlab'
  | 'xlab'
  | 'lib'
  | 'ref'
  | 'cards'
  | 'idea'
  | 'cert'
  | 'honor'
  | 'imp'
  | 'rep'
  | 't';

export interface Question {
  id: number;
  sk: number;
  t: string;
  o: string[];
  a: number;
  x?: string;
}

export interface VideoLink {
  sk: number;
  title: string;
  url: string;
}

export interface PlanChapter {
  chapter: string;
  objective: string;
  links: Array<{ url: string; label: string }>;
}

export interface RevisionItem {
  subject: SubjectId;
  topic: string;
  question: string;
  answer: string;
}

export interface FlashcardItem {
  id: string;
  subject: SubjectId;
  front: string;
  back: string;
}

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  icon: string;
  skillIndices: number[];
}

export interface MockExamAttempt {
  id: string;
  subject: SubjectId | 'all';
  date: string;
  score: number;
  total: number;
  percent: number;
  durationSec: number;
}

export interface StudentRecord {
  key: string;
  name: string;
  grade: string;
  cls: string;
  school?: string;
  ans: Record<string, number>;
  pr: Record<string, number>;
  po: Record<string, number>;
  kn: Record<string, 'known' | 'review'>;
  er: Record<string, number>;
  mk: MockExamAttempt[];
  notes?: Record<string, string>;
  visits?: number;
  updatedAt?: string;
  // Client-only cloud sync metadata (never stored directly in Firestore payload)
  docId?: string;
  ownerId?: string;
  cloudStats?: {
    done: number;
    total: number;
    correct: number;
    mastery: number;
    completion: number;
  };
}

export interface LocalDB {
  stu: Record<string, StudentRecord>;
  cur: string | null;
}

export type PrimitiveSpec = [
  [string, number, number?, number?],
  number,
  [number, number, number]?,
  [number, number, number]?,
  [number, number, number]?,
];

export type ModelPart = [string, string, PrimitiveSpec[]];

export type ModelControlType =
  | 'light'
  | 'em'
  | 'ohm'
  | 'pt'
  | 'gas'
  | 'mag'
  | 'lens'
  | 'circ'
  | null;

export interface Science3DModel {
  s: 'bio' | 'phy' | 'chem';
  i: string;
  n: string;
  idea: string;
  info: string;
  ctl: ModelControlType;
  sk: number[] | null;
  P: ModelPart[];
}

export interface PeriodicElement {
  z: number;
  s: string;
  n: string;
  m: number;
}
