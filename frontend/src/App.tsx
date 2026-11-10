/**
 * Root application component.
 *
 * Home uses the new dashboard. The other sidebar items open the
 * existing screens until those pages are redesigned.
 */

import { useState } from "react";

import Sidebar, { type AppView } from "./components/layout/Sidebar";
import Home from "./pages/Home";
import DocumentLibrary from "./components/documents/DocumentLibrary";
import ResearchWorkspace from "./components/research/ResearchWorkspace";

import "./App.css";

function ComingSoon({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <main className="home-page">
      <section className="card panel coming-soon">
        <h2>{title}</h2>
        <p>{description}</p>
      </section>
    </main>
  );
}

function App() {
  const [view, setView] = useState<AppView>("home");

  return (
    <div className="app-container">
      <Sidebar currentView={view} onNavigate={setView} />

      <div className="main-layout">
        {view === "home" && (
          <Home onViewDocuments={() => setView("documents")} />
        )}

        {view === "documents" && (
          <main className="home-page">
            <DocumentLibrary />
          </main>
        )}

        {view === "research" && (
          <main className="ask-shell">
            <ResearchWorkspace />
          </main>
        )}

        {view === "evaluation" && (
          <ComingSoon
            title="Project Evaluation"
            description="This screen will be designed in a later step. You can still add documents and ask questions from the other sections."
          />
        )}

        {view === "settings" && (
          <ComingSoon
            title="Settings"
            description="This screen will be designed in a later step."
          />
        )}
      </div>
    </div>
  );
}

export default App;
