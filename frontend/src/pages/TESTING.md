# Frontend Testing

This project uses the following testing stack:

- **Vitest** — test runner, integrated with the existing Vite build
- **React Testing Library** — renders components and queries them the way a user would
- **MSW (Mock Service Worker)** — intercepts `fetch` calls to the backend API and returns realistic mock data, so tests don't need a real database/server running
- **jsdom** — simulates a browser DOM environment for tests

## Running tests

```bash
pnpm test              # watch mode
pnpm test:coverage     # single run with coverage report
```

## What's covered

- `Dashboard.tsx` — initial render, data display from mocked API, loading state
- `Entries.tsx` — initial render, entries list populated from mocked API
- `NewEntry.tsx` — form render, category options loaded from mocked API

## Mocking approach

API handlers are defined in `src/test/mocks/handlers.ts` and registered via `src/test/mocks/server.ts`, following MSW's Node server pattern. The setup file (`src/test/setup.ts`) wires MSW into the test lifecycle and patches `window.matchMedia`, which Ant Design's responsive components require but jsdom doesn't implement natively.