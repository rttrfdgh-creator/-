import {
  Award,
  Crown,
  Flame,
  Medal,
  Sparkles,
  Star,
  Target,
  type LucideIcon,
} from 'lucide-react';
import type { StudentRecord } from '../types';
import { getStudentOverallStats } from './schoolStats';

export interface ActivityBadge {
  id: string;
  title: string;
  hint: string;
  icon: LucideIcon;
  earned: boolean;
  tone: 'gold' | 'rose' | 'plum' | 'emerald';
}

export const BADGE_TONE_CLASSES: Record<
  ActivityBadge['tone'],
  { card: string; iconWrap: string; text: string }
> = {
  gold: {
    card: 'border-[#D9A74A] bg-[#FFF9EB] dark:bg-[#3A2B12]/60',
    iconWrap: 'bg-[#FFEBB3] text-[#9C6E08] border border-[#D9A74A]/70',
    text: 'text-[#8C6106] dark:text-[#FFD97D]',
  },
  rose: {
    card: 'border-[#D4789B] bg-[#FDF1F6] dark:bg-[#3E1A2D]/60',
    iconWrap: 'bg-[#F8DCE6] text-[#9C3862] border border-[#D4789B]/60',
    text: 'text-[#9C3862] dark:text-[#F5C2D4]',
  },
  plum: {
    card: 'border-[#8D4B82] bg-[#F5EDF4] dark:bg-[#30162E]/60',
    iconWrap: 'bg-[#EAD9E8] text-[#4A1942] border border-[#8D4B82]/50',
    text: 'text-[#4A1942] dark:text-[#E5B8DE]',
  },
  emerald: {
    card: 'border-[#3C9A77] bg-[#EEF9F4] dark:bg-[#113125]/60',
    iconWrap: 'bg-[#D6F1E5] text-[#1F7A4D] border border-[#3C9A77]/50',
    text: 'text-[#1F7A4D] dark:text-[#8BE0B9]',
  },
};

export function computeStudentBadges(
  student: StudentRecord | null,
  allStudents: StudentRecord[] = [],
): ActivityBadge[] {
  const visits = student ? student.visits ?? 1 : 0;
  const stats = student
    ? getStudentOverallStats(student)
    : { done: 0, total: 0, correct: 0, mastery: 0, completion: 0 };

  const rankedByVisits = [...allStudents]
    .map((s) => ({
      key: s.key,
      visits: s.visits ?? 1,
      done: getStudentOverallStats(s).done,
    }))
    .sort((a, b) => {
      if (b.visits !== a.visits) return b.visits - a.visits;
      return b.done - a.done;
    });

  const rankPos = student
    ? rankedByVisits.findIndex((item) => item.key === student.key)
    : -1;
  const isTopStar = Boolean(student && rankPos === 0 && visits >= 1);
  const isTopThree = Boolean(student && rankPos >= 0 && rankPos < 3 && visits >= 1);

  return [
    {
      id: 'platform-star',
      title: 'نجمة المنصة',
      hint: 'الأكثر دخولًا وتفاعلًا',
      icon: Star,
      earned: isTopStar,
      tone: 'gold',
    },
    {
      id: 'top-three',
      title: 'سفيرة التميّز',
      hint: 'ضمن أعلى 3 دخولًا',
      icon: Crown,
      earned: isTopThree,
      tone: 'gold',
    },
    {
      id: 'visit-3',
      title: 'بداية مثابِرة',
      hint: '3 مرات دخول فأكثر',
      icon: Flame,
      earned: visits >= 3,
      tone: 'rose',
    },
    {
      id: 'visit-7',
      title: 'نجمة الحضور',
      hint: '7 مرات دخول فأكثر',
      icon: Sparkles,
      earned: visits >= 7,
      tone: 'plum',
    },
    {
      id: 'visit-15',
      title: 'ملكة التفاعل',
      hint: '15 مرة دخول فأكثر',
      icon: Medal,
      earned: visits >= 15,
      tone: 'gold',
    },
    {
      id: 'ans-50',
      title: 'متحدّية المعرفة',
      hint: 'إجابة 50 سؤالًا فأكثر',
      icon: Target,
      earned: stats.done >= 50,
      tone: 'plum',
    },
    {
      id: 'mastery-80',
      title: 'بطلة الإتقان',
      hint: 'إتقان 80% فأكثر (20+ سؤال)',
      icon: Award,
      earned: stats.done >= 20 && stats.mastery >= 0.8,
      tone: 'emerald',
    },
  ];
}
