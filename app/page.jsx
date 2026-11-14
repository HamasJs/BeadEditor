import CustomPattern from "./custom-pattern";
import FloralDesigner from "./floral-designer";
// import WeavingSwatch from "./weaving-swatch";

export default function Workspace() {
  return (
    <div className="floral-studio studio-workspace">
      <header className="no-print">
        <h1>Bead Studio</h1>
      </header>
      <nav className="workspace-nav no-print" aria-label="Studio sections">
        <div>
          <a href="#custom">Custom pattern</a>
          <a href="#floral">Floral designer</a>
          {/* <a href="#weaving">Weaving swatch</a> */}
        </div>
      </nav>
      <main className="workspace-main">
        <CustomPattern />
        <FloralDesigner />
        {/* <WeavingSwatch /> */}
      </main>
    </div>
  );
}
