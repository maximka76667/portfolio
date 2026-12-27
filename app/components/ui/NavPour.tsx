import NavBase, { type NavVariantProps } from "./NavBase";
import NavCrumb from "./NavCrumb";

/** How long the dot shows before it starts to stretch. */
const POP_MS = 200;
const ELASTIC ="ease-[cubic-bezier(0.34,1.56,0.64,1)]";

/**
 * 1. Pours out: the pill starts as a small solid dot on the section, then
 * stretches into the pill with an elastic edge, like a drop spreading. The
 * crumbs appear as the edge passes them.
 */
export default function NavPour({
  section,
  detail,
  active,
  onNavigate,
}: NavVariantProps) {
  const nested =
    detail.length > 0 ? (
      // Nothing shows while the screen isn't the active one. On arrival the
      // dot fades in first, then (after POP_MS) stretches into the pill; on
      // leaving, the pill folds and fades out together.
      <span
        className={`grid transition-[grid-template-columns,margin,opacity] ${ELASTIC} motion-reduce:transition-none ${
          active
            ? "-mr-2 grid-cols-[1fr] opacity-100"
            : "mr-0 grid-cols-[0fr] opacity-0"
        }`}
        style={{
          transitionDuration: active ? "700ms,700ms,150ms" : "700ms,700ms,300ms",
          transitionDelay: active ? `${POP_MS}ms,${POP_MS}ms,0ms` : "0ms",
        }}
      >
        <span
          className={`flex min-w-1.5 items-center gap-2 overflow-hidden whitespace-nowrap rounded-full text-xs transition-[height,padding,background-color] duration-700 ${ELASTIC} motion-reduce:transition-none ${
            active ? "h-5 bg-background/15 px-3" : "h-1.5 bg-background px-0"
          }`}
          style={{ transitionDelay: active ? `${POP_MS}ms` : "0ms" }}
        >
          {detail.map((crumb, i) => (
            <span
              key={i}
              className={`flex items-center gap-2 transition-opacity duration-300 ${
                active ? "opacity-100" : "opacity-0"
              }`}
              style={{ transitionDelay: active ? `${POP_MS + 250 + i * 120}ms` : "0ms" }}
            >
              {i > 0 && <span className="opacity-40">/</span>}
              <NavCrumb crumb={crumb} onNavigate={onNavigate} />
            </span>
          ))}
        </span>
      </span>
    ) : null;

  return (
    <NavBase section={section} onNavigate={onNavigate} nested={nested} />
  );
}
