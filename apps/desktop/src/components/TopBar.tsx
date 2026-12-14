import type { Theme } from "../theme";
import { Logo, MenuBarMenu, Segmented } from "./ui";

export type Mode = "create" | "studio";

export function TopBar(p: {
  projectName: string;
  dirty: boolean;
  mode: Mode;
  room: string | null;
  exporting: number | null;
  canEdit: boolean;
  inTauri: boolean;
  onMode: (m: Mode) => void;
  onImport: () => void;
  onOpen: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  autoSave: boolean;
  onToggleAutoSave: () => void;
  onExport: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSplit: () => void;
  onAddTitle: () => void;
  onDeleteSel: (ripple: boolean) => void;
  onCollab: () => void;
  /// Whether a collab relay is configured at all. Without one the button
  /// can only ever produce a connection error, so it isn't offered.
  collabAvailable: boolean;
  onZoom: (dir: 1 | -1) => void;
  hasSelection: boolean;
  onFeedback: () => void;
  theme: Theme;
  onTheme: (t: Theme) => void;
}) {
  const nextTheme: Theme = p.theme === "dark" ? "light" : "dark";
  return (
    <header className="topbar">
      <span className="brand" title="Cutlass">
        <span className="brand-mark">
          <Logo size={26} />
        </span>
        <span className="wordmark">Cutlass</span>
      </span>
      <nav className="menubar">
        <MenuBarMenu
          title="File"
          items={[
            { label: "Import media…", onSelect: p.onImport },
            { separator: true, label: "" },
            { label: "Open project…", hint: "Ctrl+O", onSelect: p.onOpen },
            { label: "Save project", hint: "Ctrl+S", onSelect: p.onSave },
            { label: "Save project as…", hint: "Ctrl+Shift+S", onSelect: p.onSaveAs },
            { label: "Auto-save", checked: p.autoSave, onSelect: p.onToggleAutoSave },
            { separator: true, label: "" },
            { label: "Export…", onSelect: p.onExport },
          ]}
        />
        <MenuBarMenu
          title="Edit"
          items={[
            { label: "Undo", hint: "Ctrl+Z", onSelect: p.onUndo },
            { label: "Redo", hint: "Ctrl+Y", onSelect: p.onRedo },
            { separator: true, label: "" },
            { label: "Add title at playhead", onSelect: p.onAddTitle },
            { label: "Split at playhead", hint: "S", onSelect: p.onSplit },
            {
              label: "Delete clip",
              hint: "Del",
              disabled: !p.hasSelection,
              onSelect: () => p.onDeleteSel(false),
            },
            {
              label: "Delete clip and close gap",
              hint: "Shift+Del",
              disabled: !p.hasSelection,
              onSelect: () => p.onDeleteSel(true),
            },
          ]}
        />
        <MenuBarMenu
          title="View"
          items={[
            { label: "Zoom in", hint: "Ctrl+Wheel", onSelect: () => p.onZoom(1) },
            { label: "Zoom out", onSelect: () => p.onZoom(-1) },
            { separator: true, label: "" },
            {
              label: p.mode === "create" ? "Switch to Studio" : "Switch to Create",
              onSelect: () => p.onMode(p.mode === "create" ? "studio" : "create"),
            },
            { separator: true, label: "" },
            { label: "Light theme", checked: p.theme === "light", onSelect: () => p.onTheme(nextTheme) },
          ]}
        />
        <MenuBarMenu
          title="Help"
          items={[
            { label: "Send feedback…", onSelect: p.onFeedback },
            { separator: true, label: "" },
            { label: `Cutlass ${__APP_VERSION__}`, disabled: true, onSelect: () => {} },
          ]}
        />
      </nav>

      <div className="mode-switch">
        <Segmented
          options={[
            { value: "create", label: "Create" },
            { value: "studio", label: "Studio" },
          ]}
          value={p.mode}
          onChange={p.onMode}
        />
      </div>

      <div className="title-block">
        <span className="project-name">{p.projectName}</span>
        <span className={`save-dot${p.dirty ? " dirty" : ""}`}>
          {p.dirty ? "● Unsaved" : "Saved"}
        </span>
        {p.room && <span className="badge live">Live · {p.room}</span>}
      </div>

      {p.mode === "create" && (
        <button className="tool-btn wide" onClick={p.onImport}>
          + Import
        </button>
      )}
      {p.mode === "studio" && (
        <div className="topbar-actions">
          <button className="tool-btn" title="Undo (Ctrl+Z)" aria-label="Undo" onClick={p.onUndo}>
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
            </svg>
          </button>
          <button className="tool-btn" title="Redo (Ctrl+Y)" aria-label="Redo" onClick={p.onRedo}>
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 14 5-5-5-5" />
              <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
            </svg>
          </button>
          {!p.room && p.collabAvailable && (
            <button className="tool-btn wide" onClick={p.onCollab} disabled={!p.inTauri}>
              Collab
            </button>
          )}
        </div>
      )}
      <button
        className="theme-btn"
        onClick={() => p.onTheme(nextTheme)}
        aria-label={nextTheme === "light" ? "Switch to the light theme" : "Switch to the dark theme"}
        title={nextTheme === "light" ? "Light theme" : "Dark theme"}
      >
        {p.theme === "dark" ? (
          // a sun: what the button switches to
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
          </svg>
        )}
      </button>
      <button
        className="export-btn"
        onClick={p.onExport}
        disabled={p.exporting !== null || !p.canEdit}
        title={p.mode === "create" ? "Export the clip in the shape you picked" : "Export the timeline…"}
      >
        {p.exporting !== null ? `Exporting ${Math.round(p.exporting * 100)}%` : "Export"}
      </button>
    </header>
  );
}
