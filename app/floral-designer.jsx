"use client";

import dynamic from "next/dynamic";
import { useId, useState } from "react";
import { floralBeads, flowers, flowerIds, frames, palette, panel, presetColors, presets } from "./floral-pattern";

const BagPreview = dynamic(() => import("./bag-preview"), {
  ssr: false,
  loading: () => <p className="bag-loading" role="status">Loading 3D preview…</p>,
});

function ColorDot({ fill }) {
  return <span className="swatch" style={{ background: fill }} aria-hidden="true" />;
}

function FloralPanel({ assignment, mode, onPaint, editable = true }) {
  const glow = useId();

  function control(label, ids) {
    return {
      role: "button", tabIndex: 0, "aria-label": label,
      onClick: () => onPaint(ids, label),
      onKeyDown(event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPaint(ids, label);
        }
      },
    };
  }

  return (
    <svg className="floral-panel" viewBox={`0 0 ${panel.width} ${panel.height}`}
      role={editable ? "group" : "img"} aria-label="Floral bead panel">
      <defs>
        <radialGradient id={glow} cx="32%" cy="24%" r="75%">
          <stop stopColor="white" stopOpacity=".62" />
          <stop offset=".55" stopColor="white" stopOpacity=".07" />
          <stop offset="1" stopColor="#311922" stopOpacity=".22" />
        </radialGradient>
      </defs>
      {floralBeads.map(({ id, x, y }) => {
        const color = palette[assignment[id]];
        const actions = editable && mode === "bead" ? control(`Bead ${id}, ${color.name}`, [id]) : {};
        return (
          <g key={id} className={actions.role ? "floral-target" : undefined} {...actions}>
            <circle cx={x} cy={y} r="7.6" fill={color.fill} />
            <circle cx={x} cy={y} r="7.6" fill={`url(#${glow})`} pointerEvents="none" />
          </g>
        );
      })}
      {editable && mode === "flower" ? flowers.map(({ id, x, y, beads }) => (
        <circle key={id} className="flower-target" cx={x} cy={y} r="25"
          {...control(`Flower ${id}`, beads.filter(bead => bead.kind === "petal").map(bead => bead.id))} />
      )) : null}
    </svg>
  );
}

export default function FloralDesigner() {
  const [history, setHistory] = useState(() => [presetColors("orchid")]);
  const [paint, setPaint] = useState("orchid");
  const [mode, setMode] = useState("flower");
  const [frame, setFrame] = useState("gold");
  const [status, setStatus] = useState("");
  const assignment = history.at(-1);
  const totals = Object.values(assignment).reduce((counts, key) => {
    counts[key] = (counts[key] ?? 0) + 1;
    return counts;
  }, {});
  const panelFallback = (
    <div className="bag-fallback" style={{ "--frame-finish": frames[frame].fill }}>
      <FloralPanel assignment={assignment} editable={false} />
    </div>
  );

  function applyPreset(key) {
    setHistory(previous => [...previous, presetColors(key)]);
    setStatus(`${presets[key].name} preset applied.`);
  }

  function paintSelection(ids, label) {
    if (ids.every(id => assignment[id] === paint)) return;
    setHistory(previous => [
      ...previous,
      { ...previous.at(-1), ...Object.fromEntries(ids.map(id => [id, paint])) },
    ]);
    setStatus(ids.length === 1 ? `Bead painted ${palette[paint].name}.` : `${label} painted ${palette[paint].name}.`);
  }

  function paintBackground() {
    paintSelection(floralBeads.filter(bead => !flowerIds.has(bead.id)).map(bead => bead.id), "Background");
  }

  return (
    <section id="floral" className="workspace-section no-print" aria-labelledby="floral-title">
      <div className="section-heading">
        <div>
          <h2 id="floral-title" tabIndex={-1}>Floral designer</h2>
          <p className="muted">{panel.columns} flowers across · {panel.rows} rows</p>
        </div>
        
      </div>
      <div className="designer-layout">
        <section className="card design-card" aria-labelledby="pattern-title">
          <h2 id="pattern-title">Paint the pattern</h2>
          <div className="controls" role="group" aria-label="Pattern presets">
            <span className="control-label">Presets</span>
            {Object.entries(presets).map(([key, { name }]) => (
              <button key={key} onClick={() => applyPreset(key)}>{name}</button>
            ))}
          </div>
          <div className="controls" role="group" aria-label="Paint tools">
            <button aria-pressed={mode === "flower"} onClick={() => setMode("flower")}>Whole flower</button>
            <button aria-pressed={mode === "bead"} onClick={() => setMode("bead")}>Single bead</button>
            <button onClick={paintBackground}>Paint background</button>
            <button disabled={history.length === 1} onClick={() => {
              setHistory(previous => previous.slice(0, -1));
              setStatus("Last change undone.");
            }}>Undo</button>
          </div>
          <div className="controls" role="group" aria-label="Bead colors">
            {Object.entries(palette).map(([key, { name, fill }]) => (
              <button key={key} aria-pressed={paint === key} aria-label={`${name} paint`} onClick={() => setPaint(key)}>
                <ColorDot fill={fill} />{name}
              </button>
            ))}
          </div>
          <p className="muted">{mode === "flower"
            ? "Select a flower to recolor its petals. Use Single bead to paint its center."
            : "Select any bead to apply the chosen color."}</p>
          <FloralPanel assignment={assignment} mode={mode} onPaint={paintSelection} />
          <p className="muted paint-status" role="status">{status}</p>
        </section>
        <div className="designer-side">
          <section className="card" aria-labelledby="preview-title">
            <h2 id="preview-title">Bag preview</h2>
            <BagPreview beads={floralBeads} panel={panel} assignment={assignment} frame={frame} fallback={panelFallback} />
            <div className="controls" role="group" aria-label="Bag frame finish">
              {Object.entries(frames).map(([key, { name, fill }]) => (
                <button key={key} aria-pressed={frame === key} onClick={() => setFrame(key)}>
                  <ColorDot fill={fill} />{name}
                </button>
              ))}
            </div>
          </section>
          <section className="card" aria-labelledby="panel-count-title">
            <h2 id="panel-count-title">Beads in one panel</h2>
            <table aria-labelledby="panel-count-title">
              <tbody>{Object.entries(totals).map(([key, count]) => (
                <tr key={key}><th scope="row"><ColorDot fill={palette[key].fill} />{palette[key].name}</th><td>{count}</td></tr>
              ))}</tbody>
              <tfoot><tr><th scope="row">Total</th><td>{floralBeads.length}</td></tr></tfoot>
            </table>
          </section>
        </div>
      </div>
    </section>
  );
}
