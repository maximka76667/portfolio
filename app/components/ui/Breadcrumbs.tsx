import { useState } from "react";
import { ListIcon } from "@phosphor-icons/react/dist/csr/List";
import { XIcon } from "@phosphor-icons/react/dist/csr/X";
import { sections } from "../../lib/breadcrumbTrails";
import NavPour from "./NavPour";

export type Crumb = { label: string; key?: string };

type BreadcrumbsProps = {
  /** The key of the main section the screen belongs to (underlined). */
  section: string;
  /** What is deeper than the section, shown after it as breadcrumbs. */
  detail: Crumb[];
  /** Whether this screen is the one being shown: the trail unfolds then. */
  active: boolean;
  onNavigate: (key: string) => void;
};

/**
 * The navbar: the main sections (always the same, so any of them can be
 * reached from anywhere), with the trail of where you are inside the current
 * section (a pillar, a project) right after it, e.g.
 * Home  Projects  Pillars / UI/UX / Lode  Contact. On phones it is a menu
 * button.
 */
export default function Breadcrumbs({
  section,
  detail,
  active,
  onNavigate,
}: BreadcrumbsProps) {
  const [open, setOpen] = useState(false);

  const handleNavigate = (key: string) => {
    setOpen(false);
    onNavigate(key);
  };

  return (
    <>
      <div className="absolute top-[calc(var(--margin)*0.5)] left-[calc(var(--margin)*0.5)] z-20 hidden sm:block">
        <NavPour
          section={section}
          detail={detail}
          active={active}
          onNavigate={onNavigate}
        />
      </div>

      <div className="absolute top-[calc(var(--margin)*0.5)] left-[calc(var(--margin)*0.5)] z-20 sm:hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close navigation" : "Open navigation"}
          className="relative flex items-center justify-center rounded-full bg-foreground/60 p-3 text-background backdrop-blur"
        >
          <ListIcon
            size={18}
            className={`transition-all duration-200 ease-out ${
              open ? "rotate-45 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100"
            }`}
          />
          <XIcon
            size={18}
            className={`absolute transition-all duration-200 ease-out ${
              open ? "rotate-0 scale-100 opacity-100" : "-rotate-45 scale-50 opacity-0"
            }`}
          />
        </button>
        <nav
          className={`absolute top-full left-0 mt-2 flex min-w-40 origin-top-left flex-col gap-2 rounded-2xl bg-foreground/60 px-4 py-3 text-sm text-background backdrop-blur transition-all duration-200 ease-out ${
            open
              ? "translate-y-0 scale-100 opacity-100"
              : "pointer-events-none -translate-y-1 scale-95 opacity-0"
          }`}
        >
          {sections.map((item) => (
            <div key={item.key} className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleNavigate(item.key!)}
                className={`text-left hover:underline ${
                  item.key === section
                    ? "underline underline-offset-4"
                    : "opacity-70"
                }`}
              >
                {item.label}
              </button>
              {/* Where you are inside this section, indented under it. */}
              {item.key === section &&
                detail.map((crumb, i) =>
                  crumb.key ? (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleNavigate(crumb.key!)}
                      className="pl-3 text-left hover:underline"
                    >
                      {crumb.label}
                    </button>
                  ) : (
                    <span key={i} className="pl-3 opacity-70">
                      {crumb.label}
                    </span>
                  ),
                )}
            </div>
          ))}
        </nav>
      </div>
    </>
  );
}
