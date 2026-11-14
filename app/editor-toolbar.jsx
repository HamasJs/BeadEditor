const paths = {
  pencil: "m4 16-1 5 5-1L20 8l-4-4L4 16ZM14 6l4 4",
  heart: "M20.8 8.6c0 3.4-4.5 7.6-8.8 11.1-4.3-3.5-8.8-7.7-8.8-11.1a4.5 4.5 0 0 1 8.8-1.2 4.5 4.5 0 0 1 8.8 1.2Z",
  eraser: "m8 20-4.4-4.4a2 2 0 0 1 0-2.8L13 3.5a2 2 0 0 1 2.8 0l4.7 4.7a2 2 0 0 1 0 2.8L11.5 20H8Zm-2-9 8 8m-3 1h10",
  undo: "M9 5 4 10l5 5m-5-5h10a5 5 0 0 1 0 10",
  clear: "M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5",
};

function IconTool({ icon, label, pressed, disabled, onClick }) {
  return (
    <div className="editor-tool">
      <button type="button" className="editor-icon" aria-label={label}
        aria-pressed={pressed} disabled={disabled} onClick={onClick}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
          strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d={paths[icon]} />
        </svg>
      </button>
      <span aria-hidden="true" className="editor-tooltip">{label}</span>
    </div>
  );
}

export default function EditorToolbar({ tool, onTool, onUndo, onClear, canUndo, canClear }) {
  return (
    <div className="editor-toolbar">
      <div className="editor-tool-group" role="group" aria-label="Drawing tools">
        <IconTool icon="pencil" label="Pencil" pressed={tool === "bead"} onClick={() => onTool("bead")} />
        <IconTool icon="eraser" label="Eraser" pressed={tool === "eraser"} onClick={() => onTool("eraser")} />
        <IconTool icon="heart" label="Place heart" pressed={tool === "heart"} onClick={() => onTool("heart")} />
      </div>
      <div className="editor-tool-group" role="group" aria-label="Edit history">
        <IconTool icon="undo" label="Undo" disabled={!canUndo} onClick={onUndo} />
        <IconTool icon="clear" label="Clear panel" disabled={!canClear} onClick={onClear} />
      </div>
    </div>
  );
}
