const ITEMS = [
  { label: "Projects", key: "projects-intro" },
  { label: "UI/UX", key: "ui-ux-intro" },
  { label: "Performance", key: "performance-intro" },
  { label: "OS Compatibility", key: "os-compatibility-intro" },
  { label: "Contact", key: "contact" },
];

type PosterNavProps = {
  onNavigate: (key: string) => void;
};

export default function PosterNav({ onNavigate }: PosterNavProps) {
  return (
    <nav className="poster-nav" aria-label="Sections">
      {ITEMS.map((item) => (
        <button
          key={item.key}
          type="button"
          className="poster-nav-item"
          onClick={() => onNavigate(item.key)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}
