// The sentence is set like the poster's headline: big, tight, stacked in short
// lines that fill the screen. The size follows both the width and the height,
// so six lines always fit.
const LINES = [
  "I’ve made",
  "different tools,",
  "but I focused",
  "a lot on the",
  "same three",
  "pillars.",
];

export default function PillarsTransitionContent() {
  return (
    <h1 className="font-display text-background w-full px-(--margin) text-left leading-[0.95] [font-size:min(9vw,13dvh)]">
      {LINES.map((line) => (
        <span key={line} className="block whitespace-nowrap">
          {line}
        </span>
      ))}
    </h1>
  );
}
