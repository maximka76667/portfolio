export type ProjectId = "hyperloop" | "swiss-kyle" | "lode";

export type ProjectLink = { label: string; url: string };

export type ProjectMeta = {
  name: string;
  /** Most important first. The sidebar shows the first few. */
  tech: string[];
  links: ProjectLink[];
};

// Technologies and links come from each project's repository.
export const projects: Record<ProjectId, ProjectMeta> = {
  hyperloop: {
    name: "Hyperloop Control Station",
    tech: [
      "Electron",
      "React",
      "TypeScript",
      "Zustand",
      "Tailwind",
      "Playwright",
      "uPlot",
      "dnd-kit",
      "TanStack Virtual",
    ],
    links: [
      { label: "Repo", url: "https://github.com/Hyperloop-UPV/software" },
    ],
  },
  "swiss-kyle": {
    name: "Swiss Kyle",
    tech: ["Tauri", "Rust", "React", "NATS", "SurrealDB", "Axum"],
    links: [{ label: "Repo", url: "https://github.com/maximka76667/swiss-kyle" }],
  },
  lode: {
    name: "Lode",
    tech: [
      "Rust",
      "Embassy",
      "STM32",
      "Axum",
      "PostgreSQL",
      "SvelteKit",
      "SSE",
      "Chart.js",
    ],
    links: [
      {
        label: "Firmware",
        url: "https://github.com/maximka76667/lode-stm32h723",
      },
      { label: "API", url: "https://github.com/maximka76667/lode-api-rust" },
      { label: "UI", url: "https://github.com/maximka76667/lode-ui" },
      { label: "Demo", url: "https://lode-ui.vercel.app/" },
    ],
  },
};
