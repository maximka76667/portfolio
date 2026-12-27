import type { ReactNode } from "react";
import type { Crumb } from "./Breadcrumbs";

type NavCrumbProps = {
  crumb: Crumb;
  onNavigate: (key: string) => void;
  /** What to show for the label; defaults to the crumb's label. */
  children?: ReactNode;
};

/** One crumb of the nested trail: a link if it has a key, else plain text. */
export default function NavCrumb({ crumb, onNavigate, children }: NavCrumbProps) {
  const label = children ?? crumb.label;
  return crumb.key ? (
    <button
      type="button"
      onClick={() => onNavigate(crumb.key!)}
      className="hover:underline"
    >
      {label}
    </button>
  ) : (
    <span className="opacity-70">{label}</span>
  );
}
