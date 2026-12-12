import type { Note } from "../types";
import { Icon } from "./Icon";
import { Badge } from "./ui";

export function NoteCard({ note, compact = false }: { note: Note; compact?: boolean }) {
  return (
    <article className={`note-card ${compact ? "is-compact" : ""}`}>
      <div className="note-head">
        <span className="note-icon"><Icon name="book-open" size={18} /></span>
        <div>
          <span className="note-topic">{note.topic}</span>
          <h3>{note.title}</h3>
        </div>
        <Badge tone="neutral">Grade {note.grade}</Badge>
      </div>
      <p className="note-summary">{note.summary}</p>
      <details className="note-details">
        <summary>Key ideas &amp; worked example <Icon name="chevron-down" size={15} /></summary>
        <ul className="note-ideas">
          {note.keyIdeas.map((idea) => (
            <li key={idea}>{idea}</li>
          ))}
        </ul>
        {note.workedExample ? (
          <div className="worked-example">
            <strong><Icon name="lightbulb" size={15} /> Worked example</strong>
            <p className="worked-prompt">{note.workedExample.prompt}</p>
            <ol>
              {note.workedExample.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        ) : null}
      </details>
    </article>
  );
}
