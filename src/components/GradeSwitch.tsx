import type { Grade } from "../types";
import { gradePreset } from "../lib/grade";
import { Icon } from "./Icon";

export function GradeQuickSwitch({
  grade,
  onChange,
  big = false,
}: {
  grade: Grade;
  onChange: (grade: Grade) => void;
  big?: boolean;
}) {
  const preset = gradePreset(grade);
  return (
    <label className={`grade-switch ${big ? "grade-switch-big" : ""}`}>
      <span className="grade-switch-icon"><Icon name="graduation" size={16} /></span>
      <span className="sr-only">Grade level</span>
      <select value={grade} onChange={(event) => onChange(Number(event.target.value) as Grade)}>
        <option value={5}>Grade 5 · Explorer</option>
        <option value={7}>Grade 7 · Navigator</option>
        <option value={10}>Grade 10 · Exam ready</option>
      </select>
      <span className="grade-switch-current">{preset.label}</span>
      <Icon name="chevron-down" size={14} />
    </label>
  );
}
