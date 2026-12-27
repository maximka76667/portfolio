# Portfolio

![Portfolio demo](public/media/demo.gif)

My portfolio site — a single page of screens that you click or scroll through,
walking through projects (Hyperloop Control Station, Swiss Kyle, Lode), each
broken down by UI/UX, performance, and OS compatibility.

Built with Next.js (App Router), React, and Tailwind CSS. Screen-to-screen
navigation is driven by `app/lib/screenDefs.tsx`, animated with GSAP, with a few
small WebGL shaders for the circle and the hover effects.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run start` — run the production build
- `npm run lint` — lint the codebase

## Structure

- `app/page.tsx` — top-level screen controller (clicks, scrolling, transitions)
- `app/lib/screenDefs.tsx` — ordered list of screens and their content
- `app/components/pages/` — per-project, per-topic page content
- `app/components/ui/` — shared building blocks (`AnnotatedBlock`, `ImageBlock`, `VideoBlock`, etc.)
- `app/lib/shaders/` — the WebGL shaders (the flying circle, the card hover ink)
- `public/media/` — project screenshots, videos, and photos
