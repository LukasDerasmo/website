# lukasderasmo.com

Source for lukasderasmo.com. React, TypeScript, Tailwind CSS, built with Vite.

```
npm install
npm run dev      # local preview at http://localhost:5173 (shows drafts too)
npm run build    # the finished site in dist/: one HTML page per section and post
npm run qa       # browser test of the built site (needs Chrome or Edge)
npm run perf     # frame-rate check of the built site
```

Résumé content lives in `src/data.ts`. Posts live in `src/posts/`.

## Publishing a post

1. **Write it.** Copy `src/posts/sample-solv-brief.md` to a new file in `src/posts/`. The file name becomes the address, so `china-taiwan.md` is published at `lukasderasmo.com/writing/china-taiwan/`. Use lowercase words joined by dashes.
2. **Fill in the top block** (the lines between the two `---` lines):
   ```
   ---
   title: "What the post is called"
   date: 2026-12-06
   summary: One sentence. It shows in the Writing list, in search results and in link previews.
   tags: [threat intelligence, china]
   draft: true
   pdf: /writing/china-taiwan.pdf
   ---
   ```
   - `date` must look like `2026-12-06`. Posts are listed newest first.
   - `pdf` is optional. To offer a PDF, put the file in `public/writing/` and give its path starting at `/writing/`. Delete the line if there's no PDF.
3. **Write the body** under the block in Markdown: `## Heading`, `**bold**`, `- list item`, `[link text](https://example.com)`.
4. **Check it** with `npm run dev`. Drafts show there with a "Draft" tag.
5. **Publish it.** Change `draft: true` to `draft: false`, then commit and push to the `source` branch. In GitHub Desktop: write a summary, click "Commit to source", then "Push origin". Or in a terminal, from this folder:
   ```
   git add src/posts
   git commit -m "Publish: post title"
   git push
   ```
   The site rebuilds itself and the post is live a couple of minutes later.

The Writing section stays off the site until the first post is published.

Drafts never leave your computer's preview: the build skips them, so they aren't on the site, in the sitemap or in the RSS feed.

## Résumé and GitHub links

Open `src/data.ts` and find `resume` and `github` near the top.

- **Résumé:** put the PDF in `public/` (for example `public/Lukas-Derasmo-Resume.pdf`), then set `resume: '/Lukas-Derasmo-Resume.pdf'`.
- **GitHub:** set `github: 'https://github.com/your-name'`.

While either is empty, its link is hidden, so there's never a link to nothing.

## How the site is deployed

- `source` holds this code. `main` holds the built site, which GitHub Pages serves at lukasderasmo.com.
- Every push to `source` runs `.github/workflows/deploy.yml`. It builds the site and copies the result to `main`.
- Pull requests into `source` get the same build as a check, without publishing anything.
- `public/CNAME` keeps the custom domain, and `public/.nojekyll` stops GitHub from reprocessing the files.
