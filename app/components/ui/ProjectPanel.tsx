import { projects, type ProjectId } from "../../lib/projects";

const MAX_TECH = 6;

type ProjectPanelProps = {
  projectId: ProjectId;
};

export default function ProjectPanel({ projectId }: ProjectPanelProps) {
  const project = projects[projectId];

  return (
    <div className="flex flex-col items-end gap-[1.2em] text-right max-sm:hidden">
      <p className="text-[1.25em]">{project.name}</p>
      <ul className="flex flex-col items-end gap-[0.5em] opacity-70">
        {project.tech.slice(0, MAX_TECH).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <ul className="flex flex-col items-end gap-[0.5em]">
        {project.links.map((link) => (
          <li key={link.url}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:no-underline"
            >
              {link.label} ↗
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
