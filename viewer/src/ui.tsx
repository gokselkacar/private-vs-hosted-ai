import { type ReactNode } from "react";

export const site = "https://gokselkacar.github.io/how-i-work/";
const icons = {
  up: "M10 18V2m-6 6 6-6 6 6",
  down: "M10 2v16m-6-6 6 6 6-6",
  save: "M10 2v11m-5-5 5 5 5-5M3 17.5h14",
  right: "M2 10h16m-6-6 6 6-6 6",
  left: "M18 10H2m6-6-6 6 6 6",
  chevron: "m7 3 7 7-7 7",
  reset: "M3.5 10a6.5 6.5 0 1 1 2 4.7M3 16v-4.5h4.5",
};
export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg className="link-icon" viewBox="0 0 20 20" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}
// A long section stays closed until someone wants it.
export function Fold({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details className="fold">
      <summary>
        <h2>{title}</h2>
      </summary>
      <div className="inside">{children}</div>
    </details>
  );
}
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
