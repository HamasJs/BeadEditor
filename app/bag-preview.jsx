import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { beadColor, frames } from "./floral-pattern";

export default function BagPreview({ assignment, frame, fallback, beads, panel }) {
  const mount = useRef(null);
  const preview = useRef(null);
  const [spinning, setSpinning] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const host = mount.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setUnavailable(true);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 60);
    camera.position.set(3.6, 2.1, 12.5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.5, 0);
    controls.enablePan = false;
    controls.minDistance = 5;
    controls.maxDistance = 24;
    controls.autoRotateSpeed = 1.25;
    controls.update();
    controls.saveState();

    const draw = () => renderer.render(scene, camera);
    controls.addEventListener("change", draw);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.setAttribute("aria-label", "Rotatable framed clutch with the current floral pattern");
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight("#fff6e8", "#788094", 2.2));
    const key = new THREE.DirectionalLight("#fff4e0", 3);
    key.position.set(-3, 7, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight("#fff", 1.5);
    rim.position.set(2, 4, -5);
    scene.add(rim);

    const beadGeometry = new THREE.IcosahedronGeometry(panel.radius ?? 0.081, 2);
    const beadMaterial = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.08 });
    const mesh = new THREE.InstancedMesh(beadGeometry, beadMaterial, beads.length * 2);
    const matrix = new THREE.Matrix4();
    beads.forEach(({ x, y }, index) => {
      const across = (x - panel.width / 2) / 100;
      const vertical = (panel.height / 2 - y) / 100 - 0.42;
      const depth = 0.47 + 0.13 * Math.sin(Math.PI * y / panel.height)
        - 0.36 * (Math.abs(across) / 3.05) ** 6;
      mesh.setMatrixAt(index, matrix.makeTranslation(across, vertical, depth));
      mesh.setMatrixAt(index + beads.length, matrix.makeTranslation(-across, vertical, -depth));
    });
    scene.add(mesh);

    const body = new THREE.Shape();
    body.moveTo(-2.91, 1.39);
    body.lineTo(2.91, 1.39);
    body.lineTo(2.86, -1.94);
    body.quadraticCurveTo(2.84, -2.28, 2.5, -2.28);
    body.lineTo(-2.5, -2.28);
    body.quadraticCurveTo(-2.84, -2.28, -2.86, -1.94);
    body.closePath();
    const backingGeometry = new THREE.ExtrudeGeometry(body, {
      depth: 0.46, bevelThickness: 0.13, bevelSize: 0.09, bevelSegments: 3,
    });
    backingGeometry.translate(0, 0, -0.23);
    const backing = new THREE.MeshStandardMaterial({ color: "#62545d", roughness: 0.95 });
    scene.add(new THREE.Mesh(backingGeometry, backing));

    const metal = new THREE.MeshStandardMaterial({ roughness: 0.29, metalness: 0.62 });
    const rail = new THREE.BoxGeometry(6.15, 0.22, 0.98);
    const clasp = new THREE.SphereGeometry(0.135, 24, 12);
    const handleCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(-2.23, 1.59, -0.08),
      new THREE.Vector3(-2.18, 4.08, -0.08),
      new THREE.Vector3(2.18, 4.08, -0.08),
      new THREE.Vector3(2.23, 1.59, -0.08),
    );
    const handle = new THREE.TubeGeometry(handleCurve, 56, 0.057, 10);
    const railMesh = new THREE.Mesh(rail, metal);
    railMesh.position.set(0, 1.48, 0);
    const claspMesh = new THREE.Mesh(clasp, metal);
    claspMesh.position.set(0, 1.67, 0.1);
    scene.add(railMesh, claspMesh, new THREE.Mesh(handle, metal));

    function resize() {
      const { clientWidth, clientHeight } = host;
      if (!clientWidth || !clientHeight) return;
      camera.aspect = clientWidth / clientHeight;
      // Keep the same framing on the limiting axis as the preview changes shape.
      const halfAngle = Math.tan(THREE.MathUtils.degToRad(37 / 2));
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfAngle / Math.min(1, camera.aspect)));
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
      draw();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    preview.current = { mesh, metal, controls, draw };
    resize();

    return () => {
      preview.current = null;
      observer.disconnect();
      controls.dispose();
      mesh.dispose();
      for (const geometry of [beadGeometry, backingGeometry, rail, clasp, handle]) geometry.dispose();
      for (const material of [beadMaterial, backing, metal]) material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [beads, panel]);

  useEffect(() => {
    if (!preview.current) return;
    const { mesh, draw } = preview.current;
    const color = new THREE.Color();
    beads.forEach(({ id }, index) => {
      color.set(beadColor(assignment[id]).fill);
      mesh.setColorAt(index, color);
      mesh.setColorAt(index + beads.length, color);
    });
    mesh.instanceColor.needsUpdate = true;
    draw();
  }, [assignment, beads, panel]);

  useEffect(() => {
    if (!preview.current) return;
    preview.current.metal.color.set(frames[frame].fill);
    preview.current.draw();
  }, [frame, beads, panel]);

  useEffect(() => {
    const viewer = preview.current;
    if (!viewer || !spinning) return;
    const { controls } = viewer;
    controls.autoRotate = true;
    let request;
    let lastTime;
    function tick(time) {
      controls.update(lastTime === undefined ? 0 : (time - lastTime) / 1000);
      lastTime = time;
      request = requestAnimationFrame(tick);
    }
    request = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(request);
      controls.autoRotate = false;
    };
  }, [spinning, beads, panel]);

  function moveCamera(action) {
    const viewer = preview.current;
    if (!viewer) return;
    const { controls, draw } = viewer;
    const camera = controls.object;
    const offset = camera.position.clone().sub(controls.target);

    if (action === "reset") {
      controls.autoRotate = false;
      setSpinning(false);
      controls.reset();
      return;
    }
    if (action === "front" || action === "back") {
      controls.autoRotate = false;
      setSpinning(false);
      offset.set(0, 0, offset.length() * (action === "front" ? 1 : -1));
    } else if (action === "in" || action === "out") {
      offset.setLength(THREE.MathUtils.clamp(offset.length() * (action === "in" ? 0.8 : 1.25),
        controls.minDistance, controls.maxDistance));
    } else {
      offset.applyAxisAngle(camera.up, (action === "left" ? -1 : 1) * Math.PI / 6);
    }

    camera.position.copy(controls.target).add(offset);
    controls.update();
    draw();
  }

  if (unavailable) return <>{fallback}<p className="muted">3D requires WebGL. Showing the front panel.</p></>;

  return (
    <>
      <div className="bag-canvas" ref={mount} />
      <p className="muted bag-hint">Drag to rotate · Scroll or pinch to zoom</p>
      <div className="controls orbit-controls" role="group" aria-label="Bag camera controls">
        <button onClick={() => moveCamera("left")} title="Rotate left" aria-label="Rotate left">↶</button>
        <button onClick={() => moveCamera("right")} title="Rotate right" aria-label="Rotate right">↷</button>
        <button onClick={() => moveCamera("out")} title="Zoom out" aria-label="Zoom out">−</button>
        <button onClick={() => moveCamera("in")} title="Zoom in" aria-label="Zoom in">+</button>
        <button onClick={() => setSpinning(value => !value)} aria-pressed={spinning}>Auto-rotate</button>
      </div>
      <div className="controls orbit-controls" role="group" aria-label="Bag viewing angles">
        <button onClick={() => moveCamera("front")}>Front</button>
        <button onClick={() => moveCamera("back")}>Back</button>
        <button onClick={() => moveCamera("reset")}>Reset view</button>
      </div>
    </>
  );
}
