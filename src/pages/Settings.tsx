import { useState } from "react";
import { useStore } from "../state/store";
import { PageHeader, Card, Button, Segmented, Field, Toggle, Checkbox, Modal, Callout, Badge } from "../components/ui";
import { PasswordSettings } from "../components/PasswordSettings";
import { SoundPanel } from "../components/SoundControl";
import { BrowserAlerts } from "../components/BrowserAlerts";
import { BackgroundPicker } from "../components/BackgroundPicker";
import { playSound, SOUND_LIBRARY } from "../lib/sound";
import { GradeQuickSwitch } from "../components/GradeSwitch";
import { Icon } from "../components/Icon";
import { navigate } from "../app/router";
import type { AccentId, FontSize, Density, ThemeMode, PopFrequency } from "../types";
import { gradePreset } from "../lib/grade";
import { POINT_VALUES } from "../lib/scoring";

const ACCENTS: { id: AccentId; label: string }[] = [
  { id: "indigo", label: "Indigo" },
  { id: "teal", label: "Teal" },
  { id: "amber", label: "Amber" },
  { id: "pink", label: "Pink" },
  { id: "violet", label: "Violet" },
];

const CARD_OPTIONS: Record<string, { key: string; label: string; description: string }[]> = {
  student: [
    { key: "plan", label: "Today's plan", description: "The study blocks built from your work and weak topics." },
    { key: "upcoming", label: "Upcoming tests & homework", description: "The next deadlines and tests." },
    { key: "practice", label: "Recommended practice", description: "A short suggestion based on recent mistakes." },
    { key: "progress", label: "Weekly progress", description: "Study minutes and goals for this week." },
    { key: "daily", label: "Daily points & streak", description: "Today's points, daily goal and consecutive-day streak." },
    { key: "leaderboard", label: "Leaderboard", description: "Your monthly position among classmates." },
  ],
  parent: [
    { key: "weekly", label: "Weekly study summary", description: "Study time this week versus last week." },
    { key: "progress", label: "Recent progress", description: "Subject bars and latest quiz scores." },
    { key: "subjects", label: "Subject averages", description: "A closer look at each subject." },
    { key: "streak", label: "Study streak", description: "How many days in a row your child has studied." },
  ],
};

const LANDING: Record<string, { value: string; label: string }[]> = {
  student: [
    { value: "home", label: "Home" },
    { value: "subjects", label: "My Subjects" },
    { value: "work", label: "My Work" },
    { value: "learning", label: "My Learning" },
    { value: "arena", label: "Arena" },
    { value: "assistant", label: "Ask Study Compass" },
    { value: "progress", label: "My Progress" },
    { value: "grades", label: "Grade Tracker" },
    { value: "reminders", label: "Test Reminders" },
  ],
  parent: [
    { value: "parent", label: "Overview" },
    { value: "parent/progress", label: "Progress" },
    { value: "parent/reminders", label: "Reminders" },
  ],
};

export function SettingsPage() {
  const {
    activeProfile,
    activeStudent,
    updateSettings,
    setGrade,
    resetSettings,
    resetDemo,
    cloud,
    signOut,
    updateProfile,
  } = useStore();
  const [resetOpen, setResetOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  if (!activeProfile) return null;
  const role = activeProfile.role;
  const settings = activeProfile.settings;
  const grade = activeStudent?.grade ?? 7;
  const preset = gradePreset(grade);
  const cardOptions = CARD_OPTIONS[role] ?? [];

  const updateNotification = (key: keyof typeof settings.notifications, value: boolean) => {
    updateSettings({ notifications: { ...settings.notifications, [key]: value } });
  };

  const pop = settings.popQuiz;
  const updatePop = (patch: Partial<NonNullable<typeof pop>>) => {
    updateSettings({
      popQuiz: {
        enabled: pop?.enabled ?? false,
        frequency: pop?.frequency ?? "normal",
        startHour: pop?.startHour ?? 16,
        endHour: pop?.endHour ?? 21,
        ...patch,
      },
    });
  };


  return (
    <div className="page">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        subtitle="Customise Study Compass for the way you study. Changes save automatically to this profile."
        actions={<Badge tone="good" icon="check">Saved automatically</Badge>}
      />

      <div className="settings-grid">
        <Card className="settings-profile-card">
          <div className="settings-profile">
            <span className={`settings-avatar avatar-${role}`}>{activeProfile.initials}</span>
            <div>
              <h2>{activeProfile.name}</h2>
              <p>{activeProfile.email}</p>
              <div className="settings-profile-tags">
                <Badge tone="accent">{role === "student" ? "Student" : "Parent"}</Badge>
                {role === "student" ? <Badge>{preset.label} · {preset.nickname}</Badge> : null}
                {role === "parent" ? <Badge>Linked to {activeStudent?.firstName ?? "your child"} · Grade {grade}</Badge> : null}
              </div>
            </div>
          </div>
          {role === "student" ? (
            <div className="settings-grade">
              <Field label="Grade level" hint="Switching grade changes the layout, wording and practice length. Your work and progress stay exactly where they are.">
                <GradeQuickSwitch grade={grade} onChange={setGrade} big />
              </Field>
              <Callout tone="info" icon="graduation" title={`${preset.label} mode`}>
                <p>{preset.encouragement}</p>
                <p className="muted-text">
                  Practice quizzes use {preset.practiceQuestions} questions and suggested blocks start at {preset.practiceMinutes} minutes.
                </p>
              </Callout>
            </div>
          ) : null}
          {role === "parent" ? (
            <Callout tone="info" icon="users" title="Linked learner">
              <p>You are viewing {activeStudent?.name ?? "your child"} (Grade {grade}). Tests and homework they add appear here automatically.</p>
            </Callout>
          ) : null}
        </Card>

        <Card title="Appearance" subtitle="Theme, accent and reading comfort apply immediately across the app.">
          <div className="settings-stack">
            <Field label="Theme">
              <Segmented<ThemeMode>
                label="Theme"
                value={settings.theme}
                onChange={(theme) => updateSettings({ theme })}
                options={[
                  { value: "light", label: "Light", icon: "sun" },
                  { value: "dark", label: "Dark", icon: "moon" },
                  { value: "system", label: "System", icon: "monitor" },
                ]}
              />
            </Field>

            <div className="accent-field">
              <span className="field-label">Accent colour</span>
              <div className="accent-row" role="group" aria-label="Accent colour">
                {ACCENTS.map((accent) => (
                  <button
                    key={accent.id}
                    type="button"
                    className={`accent-dot accent-${accent.id} ${settings.accent === accent.id ? "is-active" : ""}`}
                    onClick={() => updateSettings({ accent: accent.id })}
                    aria-label={`${accent.label} accent`}
                    aria-pressed={settings.accent === accent.id}
                    title={accent.label}
                  >
                    {settings.accent === accent.id ? <Icon name="check" size={15} /> : null}
                  </button>
                ))}
              </div>
            </div>

            <Field label="Text size">
              <Segmented<FontSize>
                label="Text size"
                value={settings.fontSize}
                onChange={(fontSize) => updateSettings({ fontSize })}
                options={[
                  { value: "small", label: "Small" },
                  { value: "medium", label: "Medium" },
                  { value: "large", label: "Large" },
                ]}
              />
            </Field>

            <Field label="Layout density" hint="Compact fits more on screen — handy on a laptop.">
              <Segmented<Density>
                label="Layout density"
                value={settings.density}
                onChange={(density) => updateSettings({ density })}
                options={[
                  { value: "standard", label: "Standard", icon: "grid" },
                  { value: "compact", label: "Compact", icon: "list" },
                ]}
              />
            </Field>

            <div className={`appearance-preview theme-preview-${settings.theme}`}>
              <span className="preview-swatch" />
              <div>
                <strong>Preview</strong>
                <p>This is how cards, buttons and links will look.</p>
              </div>
              <span className="btn btn-primary btn-sm">Primary</span>
            </div>
          </div>
        </Card>

        <Card title="Background" subtitle="Choose what sits behind your pages: built-in gradients, patterns, scenes and animations, or your own colour, gradient or photo. Saved for this profile.">
          <BackgroundPicker />
        </Card>

        <Card title="Navigation" subtitle="Choose what you see first when you open Study Compass.">
          <Field label="Default landing page">
            <select
              className="input"
              value={settings.landing}
              onChange={(event) => updateSettings({ landing: event.target.value })}
            >
              {(LANDING[role] ?? []).map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </Field>

        </Card>

        {cardOptions.length ? (
          <Card title="Dashboard cards" subtitle="Show only the cards that are useful to you.">
            <div className="checkbox-list">
              {cardOptions.map((option) => (
                <Checkbox
                  key={option.key}
                  checked={settings.homeCards[option.key] !== false}
                  onChange={(value) => updateSettings({ homeCards: { ...settings.homeCards, [option.key]: value } })}
                  label={option.label}
                  description={option.description}
                />
              ))}
            </div>
          </Card>
        ) : null}

        <Card title="Notifications" subtitle="Choose which updates you want. Reminders for individual tests are managed in Test Reminders.">
          <div className="settings-stack">
            <BrowserAlerts />
            <Checkbox
              checked={settings.notifications.tests}
              onChange={(value) => updateNotification("tests", value)}
              label={role === "parent" ? "Upcoming tests (2 days before)" : "Upcoming tests and deadlines"}
              description={role === "parent" ? `A nudge when ${activeStudent?.firstName ?? "your child"} has a test in the next two days.` : "Reminders about tests and deadlines you have scheduled."}
            />
            <Checkbox
              checked={settings.notifications.plan}
              onChange={(value) => updateNotification("plan", value)}
              label="Study plan reminders"
              description={role === "parent" ? "Weekly plan suggestions for home study." : "A prompt to plan your time when the week looks busy."}
            />
            <Checkbox
              checked={settings.notifications.weekly}
              onChange={(value) => updateNotification("weekly", value)}
              label="Weekly progress summary"
              description="A weekly recap of completion, quiz scores and study time."
            />
            <Checkbox
              checked={settings.notifications.updates}
              onChange={(value) => updateNotification("updates", value)}
              label="Progress updates"
              description="Occasional updates when a subject or topic needs attention."
            />
          </div>
        </Card>

        {role === "student" ? (
          <>
            <Card title="Pop quizzes" subtitle="Short surprise quizzes while the app is open, using your weak and learned topics.">
              <div className="settings-stack">
                <Toggle
                  checked={Boolean(pop?.enabled)}
                  onChange={(enabled) => updatePop({ enabled })}
                  label="Allow pop quizzes"
                  description="Mix topics you struggle with and topics you have already learned."
                />
                {pop?.enabled ? (
                  <>
                    <Field label="Frequency" hint="The quiz appears at a random moment inside the range, so it never feels mechanical.">
                      <select
                        className="input"
                        value={pop.frequency}
                        onChange={(event) => updatePop({ frequency: event.target.value as PopFrequency })}
                      >
                        <option value="rare">Rare — every 45–90 minutes</option>
                        <option value="normal">Normal — every 20–40 minutes</option>
                        <option value="often">Often — every 5–10 minutes</option>
                      </select>
                    </Field>
                    <div className="field-row">
                      <Field label="Study hours start">
                        <select
                          className="input"
                          value={pop.startHour}
                          onChange={(event) => {
                            const startHour = Number(event.target.value);
                            updatePop({ startHour, endHour: Math.max(startHour + 1, pop.endHour) });
                          }}
                        >
                          {Array.from({ length: 17 }, (_, i) => i + 6).map((hour) => (
                            <option key={hour} value={hour}>{String(hour).padStart(2, "0")}:00</option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Study hours end">
                        <select
                          className="input"
                          value={pop.endHour}
                          onChange={(event) => {
                            const endHour = Number(event.target.value);
                            updatePop({ endHour, startHour: Math.min(pop.startHour, endHour - 1) });
                          }}
                        >
                          {Array.from({ length: 17 }, (_, i) => i + 7).map((hour) => (
                            <option key={hour} value={hour}>{String(hour).padStart(2, "0")}:00</option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <p className="field-hint">
                      Pop quizzes only appear between {String(pop.startHour).padStart(2, "0")}:00 and {String(pop.endHour).padStart(2, "0")}:00 while this tab is open. Snooze or skip any that arrive at a bad moment.
                    </p>
                  </>
                ) : null}
              </div>
            </Card>

            <Card title="Hard Mode" subtitle="For when you want an extra push.">
              <Toggle
                checked={Boolean(settings.hardMode)}
                onChange={(hardMode) => updateSettings({ hardMode })}
                label="Enable Hard Mode"
                description="Prioritise harder questions and add a 20-second timer per question."
              />
              <Callout tone="warn" icon="flame" title="Your progress still counts">
                Hard Mode quizzes save to the same subject and topic, and still count once per month on the leaderboard.
              </Callout>
            </Card>

            <Card title="Daily points goal" subtitle="Choose how many points you want to earn each day.">
              <Field
                label="Points per day"
                hint={`Check-in +${POINT_VALUES.checkIn}, task +${POINT_VALUES.task}, quiz +${POINT_VALUES.quiz}, flashcard +${POINT_VALUES.flashcard}, focus session +${POINT_VALUES.focus}, note +${POINT_VALUES.note}.`}
                htmlFor="daily-goal"
              >
                <div className="minutes-control">
                  <input
                    id="daily-goal"
                    type="number"
                    className="input"
                    min={5}
                    max={200}
                    step={5}
                    value={settings.dailyGoal ?? 20}
                    onChange={(event) => updateSettings({ dailyGoal: Math.max(5, Math.min(200, Number(event.target.value) || 20)) })}
                  />
                  <div className="minute-chips">
                    {[10, 20, 30, 50].map((value) => (
                      <button
                        key={value}
                        type="button"
                        className={`prompt-chip ${(settings.dailyGoal ?? 20) === value ? "is-active" : ""}`}
                        onClick={() => updateSettings({ dailyGoal: value })}
                      >
                        {value} pts
                      </button>
                    ))}
                  </div>
                </div>
              </Field>
              <Callout tone="info" icon="flame" title="Streaks count app days">
                Opening the app earns the daily check-in. Any activity keeps the day alive and moves you toward the goal.
              </Callout>
            </Card>
          </>
        ) : null}

        <Card title="Music and sound" subtitle="Background music and sound effects. Saved on this device and made live in the browser, with no downloads.">
          <SoundPanel />
          <details className="sound-library">
            <summary>
              <span>Sound library</span>
              <em>Press any sound to hear it.</em>
            </summary>
            {SOUND_LIBRARY.map((group) => (
              <div className="sound-library-group" key={group.group}>
                <h4>{group.group}</h4>
                <div className="sound-library-items">
                  {group.items.map((item) => (
                    <button
                      key={item.effect}
                      type="button"
                      className="prompt-chip"
                      data-sound="own"
                      onClick={() => playSound(item.effect, { preview: true })}
                    >
                      <Icon name="play" size={11} /> {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </details>
        </Card>

        <Card title={cloud ? "Password and account" : "Password and recovery"} subtitle={cloud ? "Your account is saved online, so it works on any device. Change your password or link a parent here." : "Change your password and keep a recovery code for when you forget it."}>
          <PasswordSettings />
        </Card>

        <Card title="Reset" subtitle="Restore this profile's preferences or start the demo again.">
          <div className="reset-actions">
            <div>
              <strong>Reset settings to defaults</strong>
              <p>Theme, accent, cards and notifications return to the starting values for a {role}. Your work stays untouched.</p>
            </div>
            <Button variant="secondary" icon="refresh" onClick={() => setResetOpen(true)}>Reset settings</Button>
          </div>
          {role === "student" ? (
            <div className="reset-actions">
              <div>
                <strong>Show the "How to use" guide</strong>
                <p>Bring back the four-step guide on your home page.</p>
              </div>
              <Button
                variant="secondary"
                icon="lightbulb"
                onClick={() => {
                  updateProfile({ guideSeen: false });
                  navigate("/home");
                }}
              >
                Show guide
              </Button>
            </div>
          ) : null}
          {cloud ? null : <div className="reset-actions reset-danger">
            <div>
              <strong>Reset all demo data</strong>
              <p>Restores the original sample subjects, work, quizzes and profiles. You will be signed out.</p>
            </div>
            <Button variant="danger" icon="trash" onClick={() => setDemoOpen(true)}>Reset demo</Button>
          </div>}
        </Card>
      </div>

      <div className="settings-footer">
        <Button
          variant="ghost"
          icon="log-out"
          onClick={() => {
            signOut();
            navigate("/signin");
          }}
        >
          Switch account
        </Button>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset settings?"
        icon="refresh"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                resetSettings();
                setResetOpen(false);
              }}
            >
              Reset settings
            </Button>
          </>
        }
      >
        <p>This restores the default theme, accent, cards and notifications for your profile. It does not delete work or progress.</p>
      </Modal>

      <Modal
        open={demoOpen}
        onClose={() => setDemoOpen(false)}
        title="Reset all demo data?"
        icon="alert"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDemoOpen(false)}>Keep my data</Button>
            <Button
              variant="danger"
              onClick={() => {
                resetDemo();
                setDemoOpen(false);
                navigate("/signin");
              }}
            >
              Reset everything
            </Button>
          </>
        }
      >
        <p>This wipes everything stored in this browser and recreates the original demo. It cannot be undone.</p>
      </Modal>
    </div>
  );
}
