"use client";

import { useRef, useState } from "react";
import { PaintDiagram, WeaveDiagram } from "./diagrams";
import { beads, colors, steps } from "./pattern";

const initialAssignment = Object.fromEntries(
  Object.entries(beads).map(([id, [, , color]]) => [id, color]),
);

function ColorDot({ color }) {
  return <span className="swatch" style={{ background: color.fill }} />;
}

function ShoppingList({ assignment }) {
  const [spares, setSpares] = useState("10");
  const allowance = Math.min(100, Math.max(0, Number(spares) || 0));
  const counts = Object.values(assignment).reduce((result, key) => {
    result[key] = (result[key] || 0) + 1;
    return result;
  }, {});
  const rows = Object.entries(colors).filter(([key]) => counts[key]).map(([key, color]) => ({
    key, color, count: counts[key], quantity: counts[key] + Math.ceil(counts[key] * allowance / 100),
  }));

  return (
    <section className="card shopping" aria-labelledby="shopping-title">
      <h2 id="shopping-title">Bead shopping list</h2>
      <p className="muted">Shared beads are counted once.</p>
      <label className="no-print">
        Spare allowance (%)
        <input type="number" min="0" max="100" step="1" value={spares}
          onChange={event => setSpares(event.target.value)} />
      </label>
      <table>
        <thead><tr><th scope="col">Color</th><th scope="col">In swatch</th><th scope="col">To buy</th></tr></thead>
        <tbody>{rows.map(({ key, color, count, quantity }) => (
          <tr key={key}>
            <th scope="row"><ColorDot color={color} />{color.name}</th>
            <td>{count}</td><td>{quantity}</td>
          </tr>
        ))}</tbody>
        <tfoot><tr>
          <th scope="row">Total</th><td>{Object.keys(assignment).length}</td>
          <td>{rows.reduce((sum, row) => sum + row.quantity, 0)}</td>
        </tr></tfoot>
      </table>
    </section>
  );
}

function WeavingChart({ assignment }) {
  const [currentStep, setCurrentStep] = useState(0);
  const previous = useRef(null);
  const next = useRef(null);
  const lastStep = steps.length - 1;
  const formatRoute = ids => ids.map(pass => {
    const id = Math.abs(pass);
    return `${pass < 0 ? "+" : ""}${id} (${colors[assignment[id]].name})`;
  }).join(" → ");

  function moveStep(change) {
    const target = currentStep + change;
    setCurrentStep(target);
    if (target === 0) next.current.focus();
    if (target === lastStep) previous.current.focus();
  }

  return (
    <section className="card chart" aria-labelledby="chart-title">
      <h2 id="chart-title">Weaving chart</h2>
      <p className="muted">Draft thread path for a four-bead cross weave. The swatch still needs a physical test.</p>
      <p>Label the ends of one line A and B. Center bead 1 on the line. For each step, follow end A’s route first, then end B’s. Read each route from left to right. A <strong>+</strong> marks a new bead. When both ends finish on the same bead in a cross step, run them through it in opposite directions.</p>
      <div className="weave-guide no-print">
        <WeaveDiagram assignment={assignment} currentStep={currentStep} />
        <div>
          <div className="controls" role="group" aria-label="Navigate weaving steps">
            <button ref={previous} disabled={currentStep === 0} onClick={() => moveStep(-1)}>Previous step</button>
            <button ref={next} disabled={currentStep === lastStep} onClick={() => moveStep(1)}>Next step</button>
          </div>
          <p role="status">Step {currentStep + 1} of {steps.length} · {steps[currentStep][0].split(" · ")[1]}</p>
          <div className="legend">
            <strong className="thread-a">Solid arrow · End A</strong>
            <strong className="thread-b">Dashed arrow · End B</strong>
          </div>
          <p className="muted">+ New bead · Ring marks a destination · Pale beads are outside this step</p>
        </div>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th scope="col">Step</th><th scope="col">End A</th><th scope="col">End B</th></tr></thead>
        <tbody id="passes">{steps.map(([label, a, b], index) => {
          const active = currentStep === index ? "step" : undefined;
          return (
            <tr key={label} aria-current={active}>
              <th scope="row">
                <button className="no-print" aria-current={active} onClick={() => setCurrentStep(index)}>{label}</button>
                <span className="print-only">{label}</span>
              </th>
              <td>{formatRoute(a)}</td><td>{formatRoute(b)}</td>
            </tr>
          );
        })}</tbody>
      </table></div>
      <p className="muted">Construction reference <a href="https://kralen.nl/en/inspiratie/post/kralen-tas-maken">Kralen’s illustrated beaded bag guide</a>.</p>
    </section>
  );
}

export default function BeadStudio() {
  const [paint, setPaint] = useState("rose");
  const [mode, setMode] = useState("bead");
  const [history, setHistory] = useState([initialAssignment]);
  const [status, setStatus] = useState("");
  const beadMode = useRef(null);
  const unitMode = useRef(null);
  const assignment = history.at(-1);

  function paintBeads(ids, label) {
    if (ids.every(id => assignment[id] === paint)) return;
    const changed = Object.fromEntries(ids.map(id => [id, paint]));
    setHistory(previous => [...previous, { ...previous.at(-1), ...changed }]);
    setStatus(`${label} painted ${colors[paint].name}.`);
  }

  function undo() {
    setHistory(previous => previous.slice(0, -1));
    if (history.length === 2) (mode === "bead" ? beadMode : unitMode).current.focus();
    setStatus("Last paint action undone.");
  }

  return (
    <section id="weaving" className="workspace-section" aria-labelledby="weaving-title">
      <div className="section-heading">
        <div>
          <h2 id="weaving-title" tabIndex={-1}>Weaving swatch</h2>
          <p className="muted">Four woven units with a shared edge and a row turn.</p>
        </div>
        <button className="primary no-print" onClick={() => window.print()}>Print chart</button>
      </div>
      <div className="layout">
        <section className="card editor" aria-labelledby="editor-title">
          <h2 id="editor-title">Paint the swatch</h2>
          <div className="controls no-print" role="group" aria-label="Painting mode">
            <button ref={beadMode} aria-pressed={mode === "bead"} onClick={() => setMode("bead")}>Bead</button>
            <button ref={unitMode} aria-pressed={mode === "unit"} onClick={() => setMode("unit")}>Whole unit</button>
            <button disabled={history.length === 1} onClick={undo}>Undo</button>
          </div>
          <div className="controls no-print" role="group" aria-label="Bead color">
            {Object.entries(colors).map(([key, color]) => (
              <button key={key} aria-pressed={paint === key} onClick={() => setPaint(key)}>
                <ColorDot color={color} />{color.name}
              </button>
            ))}
          </div>
          <p className="muted no-print">{mode === "bead"
            ? "Pick a color, then select a numbered bead."
            : "Select a unit center to recolor its four beads, including shared beads."}</p>
          <PaintDiagram assignment={assignment} mode={mode} onPaint={paintBeads} />
          <p id="status" className="muted no-print" role="status">{status}</p>
        </section>
        <ShoppingList assignment={assignment} />
        <WeavingChart assignment={assignment} />
      </div>
    </section>
  );
}
