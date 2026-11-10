/**
 * Sidebar component.
 *
 * Switches between Home and the other workspace screens.
 */

import {
  BookOpen,
  Home,
  Folder,
  MessageCircle,
  BarChart3,
  Settings,
} from "lucide-react";

export type AppView =
  | "home"
  | "documents"
  | "research"
  | "evaluation"
  | "settings";

interface SidebarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
}

const mainNav: { id: AppView; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "documents", label: "My Documents", icon: Folder },
  { id: "research", label: "Ask a Question", icon: MessageCircle },
  { id: "evaluation", label: "Project Evaluation", icon: BarChart3 },
];

function Sidebar({ currentView, onNavigate }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon" aria-hidden="true">
          <BookOpen size={20} />
        </div>

        <div>
          <h2>Research Copilot</h2>
          <span>Your Document Research Assistant</span>
        </div>
      </div>

      <nav className="sidebar-navigation" aria-label="Main navigation">
        <div className="nav-group">
          {mainNav.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-item${currentView === id ? " active" : ""}`}
              aria-current={currentView === id ? "page" : undefined}
              onClick={() => onNavigate(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <button
            type="button"
            className={`nav-item${currentView === "settings" ? " active" : ""}`}
            aria-current={currentView === "settings" ? "page" : undefined}
            onClick={() => onNavigate("settings")}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </div>
      </nav>
    </aside>
  );
}

export default Sidebar;
