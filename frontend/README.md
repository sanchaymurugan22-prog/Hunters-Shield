# Frontend: Hunter's Shield web app

The app people use, on a laptop or a phone browser. It can also be installed like an app (PWA).

**Stack:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router, TanStack Query, i18next, Firebase SDK.

```
src/
├── app/          App shell: routes, page layouts (sidebar on laptop, bottom bar on phone)
├── components/   Reusable building blocks from the designs (buttons, cards, Shield Score gauge)
├── features/     One folder per feature (payments, safety report, scam scanner, ...)
├── i18n/         Text in 8 languages
├── lib/          Settings, backend client, Firebase connection
├── styles/       Colours, fonts and shared styles (design tokens)
└── test/         Test setup
public/           Logo and app icons
```

| Command (in this folder) | What it does |
|---|---|
| `npm run dev` | Start on http://localhost:5173 (or `npm run dev` from the project root to start the backend too) |
| `npm test` | Run the tests |
| `npm run lint` / `npm run typecheck` | Check code style and types |
| `npm run build` | Production build into `dist/` |

Settings: copy `.env.example` to `.env.local` only if you need to override something (backend address,
another Firebase project).
