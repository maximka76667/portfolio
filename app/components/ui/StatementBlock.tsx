import type { ReactNode } from "react";
import AnnotatedBlock from "./AnnotatedBlock";
import ImageBlock from "./ImageBlock";

type StatementBlockProps = {
  title: string;
  children: ReactNode;
  /** Image source. Omit for a text-only statement. */
  src?: string;
  /** Alt text for the image. Required with src. */
  alt?: string;
  side?: "left" | "right";
  /** Image width: any CSS size. Percentages are shares of the column. */
  width?: string;
  aspectRatio?: string;
  /** Extra classes for the block, e.g. to change the gap. */
  className?: string;
};

/**
 * A full-screen statement: an optional image with a title and caption, in a
 * centered column. Used by the one-off statement screens between the sections.
 * @param title Small heading shown above the caption.
 * @param children Caption content, usually <p> elements.
 * @param src Image source. Omit for a text-only statement.
 * @param alt Alt text for the image. Required with src.
 * @param side Which side the image appears on. Defaults to "left".
 * @param width Image width: any CSS size. Percentages are shares of the column.
 * @param aspectRatio CSS aspect-ratio of the image.
 * @param className Extra classes for the block, e.g. to change the gap.
 */
export default function StatementBlock({
  title,
  children,
  src,
  alt = "",
  side,
  width,
  aspectRatio,
  className = "",
}: StatementBlockProps) {
  const blockClassName = `px-(--margin) ${className}`;

  return (
    <div className="w-full max-w-[1950px] mx-auto">
      {src ? (
        <ImageBlock
          title={title}
          src={src}
          alt={alt}
          side={side}
          width={width}
          aspectRatio={aspectRatio}
          className={blockClassName}
        >
          {children}
        </ImageBlock>
      ) : (
        <AnnotatedBlock title={title} media={null} className={blockClassName}>
          {children}
        </AnnotatedBlock>
      )}
    </div>
  );
}
