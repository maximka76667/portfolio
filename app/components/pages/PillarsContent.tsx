import AnimatedText from "../ui/AnimatedText";
import ProjectCard from "../ui/ProjectCard";

type PillarsContentProps = {
  onSelectUiUx: () => void;
  onSelectPerformance: () => void;
  onSelectOsCompatibility: () => void;
};

export default function PillarsContent({
  onSelectUiUx,
  onSelectPerformance,
  onSelectOsCompatibility,
}: PillarsContentProps) {
  return (
    <div className="flex h-full w-full flex-col md:flex-row">
      <ProjectCard
        onClick={onSelectUiUx}
        className="h-1/3 w-full bg-background md:h-full md:w-1/3"
        inkColor="#d9c2a0"
      >
        <div className="flex h-full w-full items-center justify-center">
          <AnimatedText
            as="h1"
            className="font-display text-foreground text-2xl sm:text-4xl font-medium text-center px-4"
          >
            UI/UX
          </AnimatedText>
        </div>
      </ProjectCard>
      <ProjectCard
        onClick={onSelectPerformance}
        className="h-1/3 w-full bg-foreground md:h-full md:w-1/3"
        inkColor="#1c5c47"
      >
        <div className="flex h-full w-full items-center justify-center">
          <AnimatedText
            as="h1"
            delay={0.1}
            className="font-display text-background text-2xl sm:text-4xl font-medium text-center px-4"
          >
            Performance
          </AnimatedText>
        </div>
      </ProjectCard>
      <ProjectCard
        onClick={onSelectOsCompatibility}
        className="h-1/3 w-full bg-accent md:h-full md:w-1/3"
        inkColor="#1c1c1a"
      >
        <div className="flex h-full w-full items-center justify-center">
          <AnimatedText
            as="h1"
            delay={0.2}
            className="font-display text-background text-2xl sm:text-4xl font-medium text-center px-4"
          >
            OS Compatibility
          </AnimatedText>
        </div>
      </ProjectCard>
    </div>
  );
}
