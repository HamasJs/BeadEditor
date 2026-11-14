import { useId } from "react";
import { beads, colors, steps, units } from "./pattern";

function UnitPaths() {
  return units.map(({ label, ids }) => (
    <polygon key={label} points={ids.map(id => beads[id].slice(0, 2).join(",")).join(" ")}
      fill="none" stroke="#9b9d85" strokeWidth="2" />
  ));
}

function activation(label, onActivate) {
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onClick: onActivate,
    onKeyDown(event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onActivate();
      }
    },
  };
}

export function PaintDiagram({ assignment, mode, onPaint }) {
  return (
    <svg id="swatch" viewBox="0 0 340 285" aria-label="Numbered bead diagram">
      <UnitPaths />
      {Object.entries(beads).map(([id, [x, y]]) => {
        const color = colors[assignment[id]];
        const control = mode === "bead"
          ? activation(`Bead ${id}, ${color.name}`, () => onPaint([id], `Bead ${id}`))
          : {};
        return (
          <g key={id} className="bead" transform={`translate(${x} ${y})`} {...control}>
            <circle r="17" fill={color.fill} stroke="#29392c" />
            <text fill={color.ink}>{id}</text>
          </g>
        );
      })}
      {mode === "unit" ? units.map(({ label, ids, x, y }) => (
        <g key={label} className="unit no-print" transform={`translate(${x} ${y})`}
          {...activation(`Paint ${label} unit`, () => onPaint(ids, label))}>
          <circle r="19" fill="#fffefa" stroke="#698474" />
          <text fill="#244d3c">+</text>
        </g>
      )) : null}
    </svg>
  );
}

const threads = [
  { id: "a", color: "#8d2956" },
  { id: "b", color: "#176886", dash: "4 3" },
];

export function WeaveDiagram({ assignment, currentStep }) {
  const diagramId = useId();
  const [label, ...routes] = steps[currentStep];
  const previous = currentStep ? steps[currentStep - 1].slice(1) : [[1], [1]];
  const starts = previous.map(route => Math.abs(route.at(-1)));
  const passes = routes.flat();
  const active = new Set([...starts, ...passes.map(Math.abs)]);
  const added = new Set(passes.filter(id => id < 0).map(Math.abs));
  const destinations = new Set(routes.map(route => Math.abs(route.at(-1))));

  return (
    <svg id="weave-diagram" viewBox="0 0 340 285" role="img" aria-labelledby={`${diagramId}-title`}>
      <title id={`${diagramId}-title`}>{`${label} thread diagram`}</title>
      <defs>
        {threads.map(({ id, color }) => (
          <marker key={id} id={`${diagramId}-${id}`} viewBox="0 0 8 8" refX="7" refY="4"
            markerWidth="4" markerHeight="4" orient="auto">
            <path d="M0 0 L8 4 L0 8 Z" fill={color} />
          </marker>
        ))}
      </defs>
      <UnitPaths />
      {Object.entries(beads).map(([key, [x, y]]) => {
        const id = Number(key);
        const color = colors[assignment[id]];
        return (
          <g key={id} transform={`translate(${x} ${y})`} opacity={active.has(id) ? 1 : 0.34}>
            {destinations.has(id) ? <circle r="21" fill="none" stroke="#244d3c" strokeWidth="2" /> : null}
            <circle r="17" fill={color.fill} stroke="#29392c" />
            <text fill={color.ink} textAnchor="middle" dominantBaseline="central" fontSize="12" fontWeight="700">
              {`${added.has(id) ? "+" : ""}${id}`}
            </text>
          </g>
        );
      })}
      {routes.flatMap((route, end) => {
        const { id, color, dash } = threads[end];
        const path = [starts[end], ...route.map(Math.abs)];
        return path.slice(1).map((to, index) => {
          const [x1, y1] = beads[path[index]];
          const [x2, y2] = beads[to];
          const length = Math.hypot(x2 - x1, y2 - y1);
          const dx = (x2 - x1) / length;
          const dy = (y2 - y1) / length;
          // Offset opposite passes so both remain visible.
          return <line key={`${id}-${index}`}
            x1={x1 + dx * 20 - dy * 4} y1={y1 + dy * 20 + dx * 4}
            x2={x2 - dx * 21 - dy * 4} y2={y2 - dy * 21 + dx * 4}
            stroke={color} strokeWidth="2.6" strokeDasharray={dash}
            markerEnd={`url(#${diagramId}-${id})`} />;
        });
      })}
    </svg>
  );
}
