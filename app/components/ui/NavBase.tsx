import type { ReactNode } from "react";
import { sections } from "../../lib/breadcrumbTrails";
import type { Crumb } from "./Breadcrumbs";

/** What the navbar takes. */
export type NavVariantProps = {
  section: string;
  detail: Crumb[];
  /** Whether this screen is the one being shown: the trail animates in then. */
  active: boolean;
  onNavigate: (key: string) => void;
};

type NavBaseProps = {
  /** The key of the main section the screen belongs to (underlined). */
  section: string;
  onNavigate: (key: string) => void;
  /** Shown right after the current section: the trail inside it. */
  nested: ReactNode;
};

/** The navbar pill with the main sections; `nested` follows the current one. */
export default function NavBase({ section, onNavigate, nested }: NavBaseProps) {
  return (
    <nav className="flex items-center gap-4 rounded-full bg-foreground/60 px-4 py-2 text-sm text-background backdrop-blur">
      {sections.map((item) => (
        <span key={item.key} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate(item.key!)}
            className={`hover:underline ${
              item.key === section
                ? "underline underline-offset-4"
                : "opacity-70"
            }`}
          >
            {item.label}
          </button>
          {item.key === section && nested}
        </span>
      ))}
    </nav>
  );
}
