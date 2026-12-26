import type { ReactNode } from "react";

type ContentPageProps = {
  children: ReactNode;
};

export default function ContentPage({ children }: ContentPageProps) {
  return (
    <div className="min-h-full flex flex-col justify-center gap-32 px-(--margin) pt-24 pb-48 md:pb-100">
      {children}
    </div>
  );
}
