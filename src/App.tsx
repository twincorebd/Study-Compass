import { useEffect } from "react";
import { useStore } from "./state/store";
import { useQuiz } from "./state/quiz";
import { Shell } from "./components/Shell";
import { SignInPage } from "./pages/SignIn";
import { SignUpPage } from "./pages/SignUp";
import { ResetPasswordPage } from "./pages/ResetPassword";
import { CloudErrorPage, CloudLoading, CloudNewPasswordPage } from "./pages/CloudAccount";
import { SettingsPage } from "./pages/Settings";
import { StudentHome } from "./pages/student/Home";
import { SubjectsPage, SubjectDetailPage } from "./pages/student/Subjects";
import { WorkPage } from "./pages/student/Work";
import { LearningPage } from "./pages/student/Learning";
import { AssistantPage } from "./pages/student/Assistant";
import { ArenaPage } from "./pages/student/Arena";
import { ProgressPage } from "./pages/student/Progress";
import { GradeTrackerPage } from "./pages/student/GradeTracker";
import { RemindersPage } from "./pages/student/Reminders";
import { ParentOverview, ParentProgress, ParentReminders } from "./pages/parent/Parent";
import { landingPath, navigate, roleHome, useRoute } from "./app/router";
import { useAppearance } from "./app/useAppearance";
import { EmptyState, Card, Button } from "./components/ui";

export default function App() {
  const { activeProfile, cloudStatus, recovering } = useStore();
  const { quizOpen } = useQuiz();
  const route = useRoute();
  useAppearance(activeProfile?.settings);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [route.path]);

  useEffect(() => {
    if (!activeProfile) return;
    if (!window.location.hash || route.path === "/" || route.path === "/signin" || route.path === "/signup" || (route.path === "/reset" && !route.query.get("token"))) {
      navigate(landingPath(activeProfile.role, activeProfile.settings.landing));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProfile?.id]);

  // Cloud accounts (Supabase): wait for the session and data, and finish a password reset first.
  if (cloudStatus === "checking" || cloudStatus === "loading") return <CloudLoading />;
  if (cloudStatus === "error") return <CloudErrorPage />;
  if (recovering && activeProfile) return <CloudNewPasswordPage />;

  // A reset link from the email opens even if someone is signed in on this browser.
  if (route.path === "/reset" && route.query.get("token")) return <ResetPasswordPage />;

  if (!activeProfile) {
    if (route.path === "/signup") return <SignUpPage />;
    if (route.path === "/reset") return <ResetPasswordPage />;
    return <SignInPage />;
  }

  let page = null;
  const [first, second] = route.segments;

  if (activeProfile.role === "student") {
    if (!first || first === "home") page = <StudentHome />;
    else if (first === "subjects" && second) page = <SubjectDetailPage subjectId={second} />;
    else if (first === "subjects") page = <SubjectsPage />;
    else if (first === "work") page = <WorkPage />;
    else if (first === "learning") page = <LearningPage />;
    else if (first === "arena") page = <ArenaPage />;
    else if (first === "assistant") page = <AssistantPage />;
    else if (first === "progress") page = <ProgressPage />;
    else if (first === "grades") page = <GradeTrackerPage />;
    else if (first === "reminders") page = <RemindersPage />;
    else if (first === "settings") page = <SettingsPage />;
    else if (first === "signin" || first === "signup" || first === "reset") page = <StudentHome />;
  } else {
    if (first !== "parent") page = <ParentOverview />;
    else if (second === "progress") page = <ParentProgress />;
    else if (second === "reminders") page = <ParentReminders />;
    else if (second === "settings") page = <SettingsPage />;
    else page = <ParentOverview />;
  }

  if (!page) {
    page = (
      <div className="page">
        <Card>
          <EmptyState
            icon="compass"
            title="That page is not part of this demo"
            body="Head back to your dashboard to keep going."
            action={<Button onClick={() => navigate(roleHome(activeProfile.role))}>Back to dashboard</Button>}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className={quizOpen ? "app-quiz-open" : undefined}>
      <Shell>{page}</Shell>
    </div>
  );
}
