# Frontend: Hunter's Shield web app

The app people use, on a laptop or a phone browser. It can also be installed like an app (PWA).

**Stack:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router, TanStack Query, i18next, Firebase SDK.

```
src/
├── app/
│   ├── screens.ts    Every screen from the designs: its address, layout and build step
│   ├── navigation.ts Laptop sidebar and phone bottom menu
│   ├── router.tsx    Connects addresses to screens (screens load only when opened)
│   └── layouts/      App (sidebar / bottom menu), Onboarding, Focus (payment flow), Console
├── components/
│   ├── ui/           Building blocks from the designs: Button, Card, HeroCard, Badge, Avatar,
│   │                 IconTile, ShieldScoreGauge, TextField, Toggle, PageHeader
│   └── shell/        Logo and name, language switcher, "new version" prompt
├── features/         One folder per feature (system check, Shield Score, placeholder, ...)
├── i18n/             Text in 8 languages (en, ta, hi, te, kn, ml, bn, mr)
├── lib/              Settings, backend client, Firebase connection, small helpers
├── styles/           Colours, fonts and shared styles (design tokens)
└── test/             Test setup
public/               Logo and app icons
```

Screens that are not built yet show a placeholder naming their design and the step that builds them,
so the whole app can already be clicked through. Layout switches at 1024px: sidebar on laptops,
top bar and bottom menu on phones and tablets.

| Command (in this folder) | What it does |
|---|---|
| `npm run dev` | Start on http://localhost:5173 (or `npm run dev` from the project root to start the backend too) |
| `npm test` | Run the tests |
| `npm run lint` / `npm run typecheck` | Check code style and types |
| `npm run build` | Production build into `dist/` |

Settings: copy `.env.example` to `.env.local` only if you need to override something (backend address,
another Firebase project).
