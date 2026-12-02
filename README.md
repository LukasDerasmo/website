# lukasderasmo.com

Source for lukasderasmo.com. React, TypeScript, Tailwind CSS, built with Vite.

```
npm install
npm run dev      # local preview
npm run build    # static site in dist/
npm run qa       # browser test of the built site (needs Chrome or Edge)
npm run perf     # frame-rate check of the built site
```

The live site is served by GitHub Pages from the `main` branch, which holds the built files from `dist/` plus `CNAME`.
Resume content lives in `src/data.ts`.
