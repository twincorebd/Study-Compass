import type { Subject, SubjectIcon } from "../types";
import { SUBJECT_NAMES } from "../data/curriculum";

const ICONS: Record<string, SubjectIcon> = {
  math: "calculator",
  science: "flask",
  english: "book",
};

export function subjectIcon(subject?: Pick<Subject, "id" | "icon"> | null): SubjectIcon {
  if (!subject) return "book";
  return ICONS[subject.id] ?? subject.icon ?? "book";
}

export function subjectName(subjects: Subject[], id: string): string {
  return subjects.find((s) => s.id === id)?.name ?? SUBJECT_NAMES[id] ?? "Study";
}

export const SUBJECT_COLORS: Subject["color"][] = ["indigo", "teal", "amber", "pink", "violet"];

export const SUBJECT_ICON_OPTIONS: { value: SubjectIcon; label: string }[] = [
  { value: "calculator", label: "Calculator" },
  { value: "flask", label: "Flask" },
  { value: "book", label: "Book" },
  { value: "globe", label: "Globe" },
  { value: "palette", label: "Palette" },
  { value: "code", label: "Code" },
];
