import { type ReactNode } from "react";
import { data, ready } from "./data";
export function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      className="arrow"
      width="22"
      height="20"
      viewBox="0 0 22 20"
      aria-hidden="true"
      fill="none"
    >
      <path
        d={back ? "M20 10H2m7-7-7 7 7 7" : "M2 10h18m-7-7 7 7-7 7"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function Scope({
  label,
  children,
}: {
  label: string;
  children?: ReactNode;
}) {
  return (
    <div className="top">
      <div className="label">{label}</div>
      <div className="meta">
        {children ??
          (ready
            ? "23 Nov + 23 Dec 2026 · Saved synthetic results"
            : "Recorded results · " +
              data.pilot.first +
              " / 140 local attempts")}
      </div>
    </div>
  );
}
export function SectionTitle({
  children,
  note,
}: {
  children: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="sectionTitle">
      <h2>{children}</h2>
      {note && <div className="asideNote">{note}</div>}
    </div>
  );
}
export function Note({ children }: { children: ReactNode }) {
  return <div className="readerNote">{children}</div>;
}
export function Toggle({
  items,
  active,
  label,
}: {
  items: [string, string][];
  active: string;
  label: string;
}) {
  return (
    <div className="toggle" role="group" aria-label={label}>
      {items.map(([name, url]) => (
        <a
          key={url}
          href={url}
          aria-current={active === url ? "page" : undefined}
        >
          {name}
        </a>
      ))}
    </div>
  );
}
