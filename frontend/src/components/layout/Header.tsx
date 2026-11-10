/**
 * Header component.
 *
 * Displays the current workspace and application status.
 */

import { Bell, ChevronRight, Sparkles } from "lucide-react";

function Header() {
  return (
    <header className="app-header">
      <div className="header-title">
        <div className="header-breadcrumb">
          <span>Workspace</span>
          <ChevronRight size={14} />
          <span>Dashboard</span>
        </div>

        <h1>Research Dashboard</h1>
      </div>

      <div className="header-actions">
        <span className="env-pill">
          <Sparkles size={14} />
          RAG + ReAct
        </span>

        <button
          type="button"
          className="icon-button"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={18} />
        </button>

        <div className="user-avatar" title="User profile">
          S
        </div>
      </div>
    </header>
  );
}

export default Header;
