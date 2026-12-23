import { computeOverallStats } from '../data';
import { DEFAULT_SCHOOL } from '../store/useAppStore';
import type { StudentRecord } from '../types';

export interface SchoolRanking {
  school: string;
  studentsCount: number;
  totalVisits: number;
  totalAnswered: number;
  totalCorrect: number;
  avgMastery: number;
  avgCompletion: number;
}

export function getStudentOverallStats(student: StudentRecord) {
  if (student.cloudStats && Object.keys(student.ans ?? {}).length === 0) {
    return student.cloudStats;
  }
  return computeOverallStats(student.ans);
}

export function computeSchoolRankings(students: StudentRecord[]): SchoolRanking[] {
  const map = new Map<
    string,
    {
      studentsCount: number;
      totalVisits: number;
      totalAnswered: number;
      totalCorrect: number;
      masterySum: number;
      completionSum: number;
    }
  >();

  for (const s of students) {
    const school = (s.school ?? '').trim() || DEFAULT_SCHOOL;
    const stats = getStudentOverallStats(s);
    const visits = s.visits ?? 1;
    const prev = map.get(school) ?? {
      studentsCount: 0,
      totalVisits: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      masterySum: 0,
      completionSum: 0,
    };
    map.set(school, {
      studentsCount: prev.studentsCount + 1,
      totalVisits: prev.totalVisits + visits,
      totalAnswered: prev.totalAnswered + stats.done,
      totalCorrect: prev.totalCorrect + stats.correct,
      masterySum: prev.masterySum + stats.mastery,
      completionSum: prev.completionSum + stats.completion,
    });
  }

  return Array.from(map.entries())
    .map(([school, acc]) => ({
      school,
      studentsCount: acc.studentsCount,
      totalVisits: acc.totalVisits,
      totalAnswered: acc.totalAnswered,
      totalCorrect: acc.totalCorrect,
      avgMastery: acc.studentsCount > 0 ? acc.masterySum / acc.studentsCount : 0,
      avgCompletion: acc.studentsCount > 0 ? acc.completionSum / acc.studentsCount : 0,
    }))
    .sort((a, b) => {
      if (b.totalVisits !== a.totalVisits) return b.totalVisits - a.totalVisits;
      if (b.totalCorrect !== a.totalCorrect) return b.totalCorrect - a.totalCorrect;
      return b.studentsCount - a.studentsCount;
    });
}
