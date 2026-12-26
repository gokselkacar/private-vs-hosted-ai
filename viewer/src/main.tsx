import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { routeCase } from "./data";
import { Cases } from "./Cases";
import { Method } from "./Method";
import { Flow } from "./Flow";
import { Costs } from "./Costs";
import { Compare } from "./Compare";
import { Findings } from "./Findings";
import { Icon, site } from "./ui";
import "./styles.css";
import "./theme.css";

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
      <a className="home" href={site}>
        <Icon name="left" />
        <span>All projects</span>
      </a>
      <a className="brand" href={site + "listings/"}>
        <svg viewBox="0 0 36 32" aria-hidden="true" fill="currentColor">
          <path d="M0 1h2v30H0zm4 0h3v30H4zm5 0h4v30H9zm6 0h4v30h-4zm6 0a15 15 0 0 1 0 30z" />
        </svg>
        Private vs. Hosted AI
      </a>
      <span className="where">The original study</span>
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
        <h1>This page is not here</h1>
        <p>The link may be old. All the results are still in the study.</p>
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
      <nav className="more" aria-labelledby="moreTitle">
        <h2 id="moreTitle">More from this project</h2>
        <p>
          Start with the listings. This original study came before them and
          supplied the products. The other two pages cover more tasks and more
          local models.
        </p>
        <a href={site + "listings/"}>
          <b>The listings</b>
          <span>
            Read this first. Seven AIs checked 20 pairs of product listings.
          </span>
        </a>
        <a href={site + "comparison/"}>
          <b>Five tasks</b>
          <span>
            I gave the same five tasks to one model running on my computer and
            two running elsewhere.
          </span>
        </a>
        <a href={site + "local-models/"}>
          <b>On my own Mac</b>
          <span>
            What the AIs running on my Mac got right and how long they took.
          </span>
        </a>
      </nav>
      <footer>
        <span>
          Saved answers only. This page runs no models. All products are
          fictional.
        </span>
        <div>
          <a href={site}>All projects</a>
          <a href="https://github.com/gokselkacar/private-vs-hosted-ai">
            Code on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
