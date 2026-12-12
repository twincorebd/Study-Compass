import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { StoreProvider } from "./state/store";
import { QuizProvider } from "./state/quiz";
import "./styles/tailwind.css";
import "./styles/base.css";
import "./styles/pages.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StoreProvider>
      <QuizProvider>
        <App />
      </QuizProvider>
    </StoreProvider>
  </StrictMode>,
);
