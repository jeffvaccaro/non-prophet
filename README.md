# Non-Prophet

An idle game about building a church, saving souls, and what the money actually
goes to. See [DESIGN.md](./DESIGN.md).

```
npm install
npm run dev      # http://localhost:5173
npm run check    # svelte-check + tsc
npm run build
```

Dev URL params: `?speed=10` (time multiplier), `?reset` (wipe save).
Svelte 5 + Vite + TypeScript. Saves to localStorage. Mobile-first layout.
