import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ready, routeCase } from "./data";
import { Cases } from "./Cases";
import { Method } from "./Method";
import { Flow } from "./Flow";
import { Costs } from "./Costs";
import { Compare } from "./Compare";
import { Findings } from "./Findings";
import "./styles.css";

function readRoute() {
  const [path, q] = location.hash.substring(1).split("?");
  return { path: path || "findings", query: new URLSearchParams(q) };
}

function Header({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const links = [
    ["Findings", "#findings"],
    ["Cases", routeCase("P027", "flags")],
    ["Costs", "#costs"],
    ["Data flow", "#flow"],
    ["Method", "#method"],
  ];
  return (
    <header
      className="mast"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          document.querySelector<HTMLButtonElement>(".menu")?.focus();
        }
      }}
    >
      <a className="brand" href="#findings" onClick={() => setOpen(false)}>
        <svg viewBox="0 0 42 40" aria-hidden="true">
          <path d="M0 4h20v32H0zM23 4a16 16 0 1 1 0 32Z" fill="#185942" />
          <path d="M4 4v32M10 4v32M16 4v32" stroke="#fbf9f1" strokeWidth="2" />
        </svg>
        Private vs. Hosted AI
      </a>
      <nav aria-label="Study" id="menu" className={open ? "open" : ""}>
        {links.map(([name, url]) => (
          <a
            href={url}
            key={name}
            onClick={() => setOpen(false)}
            aria-current={
              url.slice(1).split("?")[0] === path ? "page" : undefined
            }
          >
            {name}
          </a>
        ))}
      </nav>
      <div className="date">
        {ready ? "Recorded results" : "Historical results"}
      </div>
      <button
        type="button"
        className="menu"
        aria-controls="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Close" : "Menu"}{" "}
        <span aria-hidden="true">{open ? "×" : "≡"}</span>
      </button>
    </header>
  );
}
function App() {
  const [{ path, query }, setView] = useState(readRoute);
  useEffect(() => {
    const switchPage = () => {
      const target = readRoute();
      setView(target);
      if (
        path !== target.path ||
        query.get("view") !== target.query.get("view") ||
        query.get("scope") !== target.query.get("scope")
      ) {
        window.scrollTo({ top: 0, behavior: "instant" });
        requestAnimationFrame(() =>
          document.getElementById("content")?.focus({ preventScroll: true }),
        );
      }
    };
    addEventListener("hashchange", switchPage);
    return () => removeEventListener("hashchange", switchPage);
  }, [path, query]);
  const page =
    path === "method" ? (
      <Method />
    ) : path === "flow" ? (
      <Flow query={query} />
    ) : path === "costs" ? (
      <Costs />
    ) : path === "cases" ? (
      <Cases query={query} />
    ) : path === "findings" ? (
      query.get("view") === "compare" ? (
        <Compare query={query} />
      ) : (
        <Findings key={query.get("scope")} query={query} />
      )
    ) : (
      <div className="fallback">
        <h1>Page unavailable</h1>
        <a href="#findings">Back to the findings</a>
      </div>
    );
  return (
    <div className="wrap">
      <a
        href="#content"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("content")?.focus();
        }}
      >
        Skip to evidence
      </a>
      <Header path={path} />
      <main id="content" tabIndex={-1}>
        {page}
      </main>
      <footer>
        <span>Checked listings &nbsp; / &nbsp; Synthetic study</span>
        <span>
          Saved responses &nbsp; · &nbsp; No live inference &nbsp; · &nbsp;{" "}
          <a href="#method">Method</a>
        </span>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
