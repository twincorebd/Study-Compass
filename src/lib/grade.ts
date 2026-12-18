import type { Grade } from "../types";

export interface GradePreset {
  grade: Grade;
  label: string;
  nickname: string;
  homeTitle: string;
  homeSubtitle: string;
  practiceQuestions: number;
  practiceMinutes: number;
  simpler: boolean;
  showExamCountdown: boolean;
  showRevisionPlan: boolean;
  showGradeTracker: boolean;
  showQuickTiles: boolean;
  shortQuizLabel: string;
  encouragement: string;
}

export const GRADE_PRESETS: Record<Grade, GradePreset> = {
  5: {
    grade: 5,
    label: "Grade 5",
    nickname: "Explorer",
    homeTitle: "Good to study!",
    homeSubtitle: "Stay on track and build good habits.",
    practiceQuestions: 15,
    practiceMinutes: 10,
    simpler: true,
    showExamCountdown: false,
    showRevisionPlan: false,
    showGradeTracker: false,
    showQuickTiles: true,
    shortQuizLabel: "Quick quiz",
    encouragement: "Small steps every day make a big difference. You've got this!",
  },
  7: {
    grade: 7,
    label: "Grade 7",
    nickname: "Navigator",
    homeTitle: "Today",
    homeSubtitle: "Your plan, tasks and progress at a glance.",
    practiceQuestions: 15,
    practiceMinutes: 20,
    simpler: false,
    showExamCountdown: false,
    showRevisionPlan: true,
    showGradeTracker: true,
    showQuickTiles: false,
    shortQuizLabel: "Practice quiz",
    encouragement: "A balanced week: homework, a little revision and one practice quiz.",
  },
  10: {
    grade: 10,
    label: "Grade 10",
    nickname: "Exam ready",
    homeTitle: "Home",
    homeSubtitle: "Focus, revise and get ready for your O Levels.",
    practiceQuestions: 15,
    practiceMinutes: 25,
    simpler: false,
    showExamCountdown: true,
    showRevisionPlan: true,
    showGradeTracker: true,
    showQuickTiles: false,
    shortQuizLabel: "Exam practice",
    encouragement: "Protect your revision blocks. Little and often beats one long night.",
  },
};

export function gradePreset(grade: Grade | undefined): GradePreset {
  return GRADE_PRESETS[grade ?? 7];
}
