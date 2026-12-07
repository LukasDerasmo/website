# lukasderasmo.com

Source for lukasderasmo.com. React, TypeScript, Tailwind CSS, built with Vite.

```
npm install
npm run dev           # local preview at http://localhost:5173 (drafts show here)
npm run build         # the finished site, one HTML file per page, in dist/
npm run preview       # serve dist/ at http://localhost:4174 the way GitHub Pages does
npm run qa            # browser test of the built site (needs Chrome or Edge)
npm run perf          # main-thread and frame-rate check of the built site
npm run build:drafts  # a build that includes draft posts, for checking them
```

Resume content lives in `src/data.ts`. The email, LinkedIn, GitHub and résumé links all come from `profile` at the top of that file.

## Pages

Every section has its own address: `/projects/`, `/writing/`, `/upcoming/`, `/organizations/`, `/education/`, `/toolkit/`, `/contact/`, and `/writing/<post>/` for each post.
`npm run build` writes each one as a real HTML page (`dist/projects/index.html` and so on), so the content is there before any JavaScript runs.
It also writes `404.html`, `sitemap.xml` and `rss.xml`. `public/CNAME` keeps the custom domain.

## Résumé

Save the PDF as `public/resume.pdf`, then build. The résumé link appears in Contact and the footer only once that file exists.

## Publishing a post

1. Add a Markdown file to `src/posts/`. The file name becomes the address: `src/posts/lazarus-bridge-hack.md` is published at `/writing/lazarus-bridge-hack/`. Use lowercase words and hyphens.
2. Start the file with this block, then write the post in Markdown under it:

   ```
   ---
   title: "The Lazarus Group's bridge hack, traced"
   date: 2027-01-15
   summary: One line that appears in the Writing list and in link previews.
   tags: [blockchain forensics, DPRK]
   draft: false
   pdf: /pdfs/lazarus-bridge-hack.pdf
   ---
   ```

   - `date` must look like `2027-01-15`. The newest post is listed first.
   - `pdf` is optional. Put the file in `public/pdfs/` and the post gets a Download PDF button. Leave the line out if there's no PDF.
   - `draft: true` keeps the post off the live site, the sitemap and the RSS feed. It still shows in `npm run dev`, marked Draft.
   - `src/posts/sample-intel-brief.md` is a draft that shows the house format: Bottom Line Up Front, Key Judgments with confidence levels, Analysis, Sources.
3. Check it: run `npm run dev` and open http://localhost:5173/writing/.
4. Set `draft: false`, then commit and push:

   ```
   git add src/posts
   git commit -m "Publish: Lazarus bridge hack"
   git push
   ```

5. Deploy (below). The build fails with a plain message if a post is missing its title, date or summary, or names a PDF that isn't in `public/`.

## Deploying

GitHub Pages serves the `main` branch, which holds only the built files. Source lives on `source`.

1. On `source`, run `npm run build` (and `npm run qa` if you like).
2. Copy everything inside `dist/` onto the `main` branch, replacing what's there (keep `CNAME` and `.nojekyll`; the build includes both), commit, and push `main`.

