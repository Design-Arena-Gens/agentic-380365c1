## Dream Football XI Builder

Design, balance, and visualize an entire football squad directly in the browser. This project was built with Next.js 16, React Server Components, and Tailwind CSS.

### Features

- Dynamic formation switcher with five tactical presets.
- Interactive pitch board that maps every assignment in real time.
- Starting eleven manager with role-aware player suggestions.
- Bench and recruitment center for adding, releasing, and scouting players.
- Team identity editor covering staff, philosophy, colors, and club motto.

### Local Development

```bash
npm install
npm run dev
```

Visit http://localhost:3000 to load the planner. UI changes in `src/app/page.tsx` support hot reload.

### Quality Gates

- `npm run lint` runs ESLint with the Next.js shareable config.
- `npm run build` compiles the production bundle and validates TypeScript types.

### Deployment

The project is optimized for Vercel. After authenticating with the Vercel CLI, deploy with:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-380365c1
```

Replace `$VERCEL_TOKEN` with an existing access token if it is not set in your environment.
