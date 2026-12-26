import { screenDefs } from "../../lib/screenDefs";
import { toneClass } from "../../lib/progress";

const lastIndex = screenDefs.length - 1;

type ProgressSidebarProps = {
  /** Index of the screen being shown. */
  index: number;
};

/** A thin full-height line on the right edge that fills as you move through the pages. */
export default function ProgressSidebar({ index }: ProgressSidebarProps) {
  const progress = Math.min(1, index / lastIndex);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed right-0 top-0 z-30 h-dvh w-[5px] transition-colors duration-500 ${toneClass(
        screenDefs[index].className,
      )}`}
    >
      <div className="absolute inset-0 bg-current opacity-30" />
      <div
        className="absolute left-0 top-0 w-full bg-current transition-[height] duration-[750ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
        style={{ height: `${progress * 100}%` }}
      />
    </div>
  );
}
