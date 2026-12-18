import type { IconName } from "./Icon";
import { Icon } from "./Icon";
import { Button } from "./ui";
import { navigate } from "../app/router";
import { DemoVideo, DEMO_LENGTH } from "./DemoVideo";

/** The four-step loop a new student needs to understand in under a minute. */
export const HOW_IT_WORKS_STEPS: { icon: IconName; title: string; body: string; path: string; cta: string }[] = [
  {
    icon: "check-square",
    title: "Add your work",
    body: "Put homework and tests in My Work with a due date. Add a reminder for tests.",
    path: "/work",
    cta: "Add work",
  },
  {
    icon: "compass",
    title: "Get a plan",
    body: "Tell Study Compass how many minutes you have. It picks what to do first and says why.",
    path: "/assistant?minutes=30",
    cta: "Make a plan",
  },
  {
    icon: "brain",
    title: "Practise",
    body: "Study notes and flashcards, then take quizzes: multiple choice, fill in the blank, short and long answers.",
    path: "/learning",
    cta: "Practise",
  },
  {
    icon: "chart",
    title: "See your progress",
    body: "Points, streaks, quiz scores and grades update as you go. Your parent sees them too.",
    path: "/progress",
    cta: "Progress",
  },
];

/** Compact numbered list for the sign-in page. */
export function HowItWorksList() {
  return (
    <section className="how-steps how-steps-compact" aria-labelledby="how-steps-title">
      <h3 id="how-steps-title">How Study Compass works</h3>
      <ol>
        {HOW_IT_WORKS_STEPS.map((step, index) => (
          <li key={step.title}>
            <span className="how-step-num" aria-hidden="true">{index + 1}</span>
            <div>
              <strong>{step.title}</strong>
              <span>{step.body}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** First-visit card on the student home page, with a shortcut for each step. */
export function HowItWorksCard({ onDismiss }: { onDismiss: () => void }) {
  return (
    <section className="card how-steps how-steps-card" aria-labelledby="how-card-title">
      <div className="how-steps-head">
        <div>
          <span className="pill pill-accent"><Icon name="lightbulb" size={13} /> Start here</span>
          <h2 id="how-card-title">How to use Study Compass</h2>
          <p>Watch the {DEMO_LENGTH} demo, then follow the four steps. After that the rest of the app will make sense.</p>
        </div>
        <Button variant="secondary" size="sm" icon="check" onClick={onDismiss}>Got it</Button>
      </div>
      <DemoVideo />
      <ol>
        {HOW_IT_WORKS_STEPS.map((step, index) => (
          <li key={step.title}>
            <span className="how-step-icon"><Icon name={step.icon} size={18} /></span>
            <div>
              <strong>{index + 1}. {step.title}</strong>
              <span>{step.body}</span>
              <button type="button" className="link-btn" onClick={() => navigate(step.path)}>
                {step.cta} <Icon name="arrow-right" size={13} />
              </button>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
