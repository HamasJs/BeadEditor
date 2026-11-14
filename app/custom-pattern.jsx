"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import EditorToolbar from "./editor-toolbar";
import { beadColor, frames, palette } from "./floral-pattern";
import { blank, cells, height, makeGuide, placeHeart, width } from "./grid-pattern";

const BagPreview = dynamic(() => import("./bag-preview"), {
  ssr: false,
  loading: () => <p className="bag-loading" role="status">Loading 3D preview…</p>,
});

const previewPanel = { width: 608, height: 388, radius: 0.108 };
const previewBeads = cells.map(({ id, row, column }) => ({
  id,
  x: (column + 0.5) * previewPanel.width / width,
  y: (row + 0.5) * previewPanel.height / height,
}));

const emptyPanel = () => Array(cells.length).fill(blank);
const defaultOrder = { bottom: true, right: false, alternate: true };

function BeadGrid({ pattern, progress, firstDesign, onSelect, strokeColor, onStroke }) {
  const [focused, setFocused] = useState(0);
  const [draft, setDraft] = useState(null);
  const stroke = useRef(null);

  function extendStroke(id) {
    const active = stroke.current;
    if (active.last === id) return;
    const from = cells[active.last ?? id];
    const to = cells[id];
    const rows = to.row - from.row;
    const columns = to.column - from.column;
    const length = Math.max(Math.abs(rows), Math.abs(columns), 1);
    const next = [...active.pattern];
    for (let index = 0; index <= length; index++) {
      const row = from.row + Math.round(rows * index / length);
      const column = from.column + Math.round(columns * index / length);
      next[row * width + column] = active.color;
    }
    active.last = id;
    active.pattern = next;
    setDraft(next);
  }

  function finishStroke(event) {
    if (stroke.current?.pointer !== event.pointerId) return;
    const { pattern: next, color } = stroke.current;
    stroke.current = null;
    setDraft(null);
    onStroke(next, color);
  }
  return (
    <div className="bead-grid" role="group" aria-label="Bag panel"
      style={{ "--columns": width }} data-drawing={strokeColor !== null}
      onPointerDown={event => {
        const bead = event.target.closest("[data-cell]");
        if (!bead || strokeColor === null || !event.isPrimary || event.button !== 0) return;
        stroke.current = { pointer: event.pointerId, pattern, color: strokeColor, last: null };
        event.currentTarget.setPointerCapture(event.pointerId);
        extendStroke(Number(bead.dataset.cell));
      }}
      onPointerMove={event => {
        if (stroke.current?.pointer !== event.pointerId) return;
        const bead = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-cell]");
        if (bead && event.currentTarget.contains(bead)) extendStroke(Number(bead.dataset.cell));
      }}
      onPointerUp={finishStroke} onPointerCancel={finishStroke} onLostPointerCapture={finishStroke}>
      {cells.map(({ id, row, column }) => {
        const color = beadColor((draft ?? pattern)[id]);
        const active = progress?.has(id);
        return (
          <button key={id} type="button" className="grid-bead" data-cell={id}
            data-highlight={active ? "true" : undefined}
            data-first={firstDesign === id ? "true" : undefined}
            tabIndex={focused === id ? 0 : -1}
            aria-label={`Panel row ${row + 1}, column ${column + 1}, ${color.name}${active ? ", current bead or group" : ""}`}
            style={{ "--bead-color": color.fill }}
            onClick={event => { if (strokeColor === null || event.detail === 0) onSelect(id); }}
            onFocus={() => setFocused(id)}
            onKeyDown={event => {
              const moves = { ArrowUp: -width, ArrowDown: width, ArrowLeft: -1, ArrowRight: 1 };
              const move = moves[event.key];
              if (!move) return;
              event.preventDefault();
              if ((move === -1 && column === 0) || (move === 1 && column === width - 1)) return;
              event.currentTarget.parentElement.querySelector(`[data-cell="${id + move}"]`)?.focus();
            }}
          />
        );
      })}
    </div>
  );
}

export default function PatternStudio() {
  const [showPreview, setShowPreview] = useState(false);
  const [frame, setFrame] = useState("gold");
  const [history, setHistory] = useState(() => [emptyPanel()]);
  const [paint, setPaint] = useState("orchid");
  const [hexDraft, setHexDraft] = useState("#6c58ce");
  const [customColor, setCustomColor] = useState("#6c58ce");
  const [tool, setTool] = useState("bead");
  const [view, setView] = useState("design");
  const [order, setOrder] = useState(defaultOrder);
  const [granularity, setGranularity] = useState("group");
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("");
  const pattern = history.at(-1);
  const guide = makeGuide(pattern, order);
  const first = guide.find(group => group.color !== blank);
  const sequence = granularity === "group" ? guide : guide.flatMap(group =>
    group.ids.map((id, index) => ({ ...group, start: group.start + index, ids: [id] })),
  );
  const current = sequence[step];
  const weaving = view === "guide";
  const progress = weaving ? new Set(current.ids) : null;

  function save(next, message) {
    if (next.every((color, id) => color === pattern[id])) return;
    setHistory(previous => [...previous, next]);
    setStep(0);
    setStatus(message);
  }

  function select(id) {
    if (weaving) {
      setStep(sequence.findIndex(group => group.ids.includes(id)));
      return;
    }
    if (tool === "heart") {
      const { row, column } = cells[id];
      const next = placeHeart(pattern, row, column, paint);
      if (!next) {
        setStatus("Choose a spot closer to the middle so the whole heart fits.");
        return;
      }
      save(next, "Heart placed.");
      return;
    }
    const next = [...pattern];
    next[id] = tool === "eraser" ? blank : paint;
    save(next, tool === "eraser" ? "Bead erased." : `Bead painted ${beadColor(paint).name}.`);
  }

  function choosePaint(color) {
    setPaint(color);
    if (tool === "eraser") setTool("bead");
  }

  function chooseCustomColor(value) {
    const hex = value.trim().replace(/^#/, "").toLowerCase();
    if (!/^[0-9a-f]{6}$/.test(hex)) return;
    const color = `#${hex}`;
    setCustomColor(color);
  }

  function changeOrder(key, checked) {
    setOrder(previous => ({ ...previous, [key]: checked }));
    setStep(0);
  }

  function changeGranularity(next) {
    const id = current.ids[0];
    setGranularity(next);
    setStep(next === "group"
      ? guide.findIndex(group => group.ids.includes(id))
      : guide.flatMap(group => group.ids).indexOf(id));
  }

  const end = current.start + current.ids.length - 1;

  return (
    <section id="custom" className="workspace-section no-print" aria-labelledby="custom-title">
      <div className="section-heading">
        <div>
          <h2 id="custom-title" tabIndex={-1}>Custom pattern</h2>
          <p className="muted">{width} beads across · {height} rows</p>
        </div>
        
      </div>
      <div className="designer-layout">
        <section className="card design-card" aria-labelledby="panel-title">
          <div className="editor-workspace" data-guide={weaving}>
            {!weaving ? <EditorToolbar tool={tool} onTool={setTool}
              canUndo={history.length > 1} canClear={pattern.some(color => color !== blank)}
              onUndo={() => {
                setHistory(previous => previous.length > 1 ? previous.slice(0, -1) : previous);
                setStep(0);
                setStatus("Last change undone.");
              }}
              onClear={() => save(emptyPanel(), "Panel cleared.")} /> : null}
            <div className="editor-surface">
              <h2 id="panel-title">{weaving ? "Follow the panel" : "Draw your pattern"}</h2>
              <p className="muted">{weaving
                ? "Outlined beads are next. Select a bead to jump to it."
                : { bead: "Click or drag across beads to paint.", heart: "Select where the center of the heart should go.", eraser: "Click or drag to erase beads." }[tool]}</p>
              <BeadGrid pattern={pattern} progress={progress} firstDesign={first?.ids[0]} onSelect={select}
                strokeColor={weaving || tool === "heart" ? null : tool === "eraser" ? blank : paint}
                onStroke={(next, color) => save(next, tool === "eraser" ? "Stroke erased." : `Painted ${beadColor(color).name}.`)} />
              {!weaving ? (
                <div className="editor-palette" role="group" aria-label="Paint color">
                  {Object.entries(palette).map(([key, color]) => (
                    <button key={key} type="button" className="palette-dot" aria-label={color.name}
                      title={color.name} aria-pressed={paint === key} style={{ "--bead-color": color.fill }}
                      onClick={() => choosePaint(key)} />
                  ))}
                  <details className="custom-paint">
                    <summary>
                      <span className="custom-paint-chip" style={{ background: customColor }} />
                      Custom color
                      <span className="custom-paint-chevron" aria-hidden="true" />
                    </summary>
                    <div className="custom-paint-panel">
                      <label className="custom-paint-field">
                        Pick a color
                        <input type="color" aria-label="Custom paint color" value={customColor}
                          onChange={event => {
                            setHexDraft(event.target.value);
                            chooseCustomColor(event.target.value);
                          }} />
                      </label>
                      <label className="custom-paint-field">
                        Hex color
                        <input className="paint-hex" value={hexDraft} spellCheck={false} maxLength={7}
                          onChange={event => {
                            setHexDraft(event.target.value);
                            chooseCustomColor(event.target.value);
                          }}
                          onBlur={() => setHexDraft(customColor)} />
                      </label>
                      <button type="button" className="primary" onClick={event => {
                        choosePaint(customColor);
                        const details = event.currentTarget.closest("details");
                        details.open = false;
                        details.querySelector("summary").focus();
                      }}>Use color</button>
                    </div>
                  </details>
                  <span className="active-paint muted" aria-live="polite">
                    <span className="swatch" style={{ background: beadColor(paint).fill }} />
                    {beadColor(paint).name}
                  </span>
                </div>
              ) : null}
              <p className="muted paint-status" role="status">{weaving ? "" : status}</p>
            </div>
          </div>
        </section>
        <aside className="designer-side">
          <section className="card custom-preview" aria-labelledby="custom-preview-title">
            <div className="controls">
              <h2 id="custom-preview-title">Custom bag preview</h2>
              <button type="button" aria-expanded={showPreview} aria-controls="custom-preview-content"
                onClick={() => setShowPreview(value => !value)}>
                {showPreview ? "Hide preview" : "Show 3D preview"}
              </button>
            </div>
            <div id="custom-preview-content" hidden={!showPreview}>
              {showPreview ? (
                <>
                  <BagPreview beads={previewBeads} panel={previewPanel} assignment={pattern} frame={frame}
                    fallback={<div className="custom-preview-flat" role="img" aria-label="Custom bag front panel"
                      style={{ "--columns": width, "--frame-finish": frames[frame].fill }}>
                      {pattern.map((color, id) => <span key={id} style={{ background: beadColor(color).fill }} />)}
                    </div>} />
                  <div className="controls custom-frame-controls" role="group" aria-label="Custom bag frame finish">
                    {Object.entries(frames).map(([key, { name, fill }]) => (
                      <button key={key} type="button" aria-pressed={frame === key} onClick={() => setFrame(key)}>
                        <span className="swatch" style={{ background: fill }} />{name}
                      </button>
                    ))}
                  </div>
                  <p className="muted">Your pattern appears on both sides of the preview.</p>
                </>
              ) : null}
            </div>
          </section>
          <section className="card guide-card" aria-labelledby="guide-title">
            <h2 id="guide-title">Color-change guide</h2>
            <fieldset className="guide-order">
              <legend>How you work</legend>
              <label>Start edge <select value={order.bottom ? "bottom" : "top"} onChange={event => changeOrder("bottom", event.target.value === "bottom")}><option value="bottom">Bottom</option><option value="top">Top</option></select></label>
              <label>First row <select value={order.right ? "right" : "left"} onChange={event => changeOrder("right", event.target.value === "right")}><option value="left">Left to right</option><option value="right">Right to left</option></select></label>
              <label><input type="checkbox" checked={order.alternate} onChange={event => changeOrder("alternate", event.target.checked)} /> Reverse direction each row</label>
            </fieldset>
            <p className="motif-start">{first ? <>First design bead <strong>row {first.rowNumber}, bead {first.start}</strong> in your working order.</> : "Add a design to find its first bead."}</p>
            {first ? <button onClick={() => {
              setStep(sequence.findIndex(group => group.ids.includes(first.ids[0])));
              setView("guide");
            }}>Jump to first design bead</button> : null}
            {weaving ? (
              <>
                <button onClick={() => setView("design")}>Back to editing</button>
                <div className="controls" role="group" aria-label="Guide step size">
                  <button aria-pressed={granularity === "group"} onClick={() => changeGranularity("group")}>Color group</button>
                  <button aria-pressed={granularity === "bead"} onClick={() => changeGranularity("bead")}>One bead</button>
                </div>
                <div className="guide-current" aria-live="polite">
                  <p>Row {current.rowNumber} · {current.reverse ? "Right to left" : "Left to right"}</p>
                  <strong><span className="swatch" style={{ background: beadColor(current.color).fill }} />{current.ids.length} {beadColor(current.color).name} {current.ids.length === 1 ? "bead" : "beads"}</strong>
                  <p>{end === current.start ? `Bead ${end}` : `Beads ${current.start}–${end}`} of {width}</p>
                </div>
                <div className="controls">
                  <button disabled={step === 0} onClick={() => setStep(previous => previous - 1)}>Previous</button>
                  <button className="primary" disabled={step === sequence.length - 1}
                    onClick={() => setStep(previous => previous + 1)}>Next</button>
                  <span className="muted">{step + 1} / {sequence.length}</span>
                </div>
              </>
            ) : <button className="primary" onClick={() => setView("guide")}>Start weaving guide</button>}
            <p className="muted">Use your usual stitch. This guide tracks bead colors and placement.</p>
          </section>
        </aside>
      </div>
    </section>
  );
}
