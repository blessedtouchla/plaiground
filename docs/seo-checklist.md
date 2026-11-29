# SEO checklist for every new page and blog post

Run `npm run seo:check` before opening a PR. It fails on canonical, sitemap, and structured data errors and warns on titles and descriptions.

## URL and canonical
- Blog posts live at `/blog/<slug>`, served by `blog-<slug>.html` through a rewrite in `vercel.json`. Add the rewrite and a 301 from `/blog-<slug>.html` to `/blog/<slug>`.
- `<link rel="canonical">` is the full `https://www.wannaplai.com/...` URL of the page itself, with no trailing slash, no `.html`, and no query string.
- `og:url` matches the canonical exactly.
- Never point a canonical at a URL that redirects or 404s.
- Never serve the same page at two URLs with a 200. If an old URL must keep working, make it a 301 to the canonical.
- Internal links use the canonical URL (for example `/album-cover-maker`, not `/cover-art`).

## Sitemap
- Add the canonical URL to `sitemap.xml` in the same PR. Only list URLs that return 200 and declare themselves canonical.
- Run `npm run seo:sitemap` to refresh `lastmod` from git history.

## Head tags
- `<title>`: 65 characters or less, main keyword first, ends with `| PLAIGROUND`. Unique across the site.
- Meta description: 70 to 165 characters, plain words, says what the reader gets. No hype, no payout promises.
- Open Graph and Twitter: `og:type` is `article` for posts, plus `og:title`, `og:description`, `og:image` (the post hero, 1200x630), `twitter:card` = `summary_large_image`.
- JSON-LD: `BlogPosting` with `headline`, `description`, `image`, `datePublished`, `dateModified`, `mainEntityOfPage`, `author`, `publisher`; a `BreadcrumbList` (Home > Blog > Post); `FAQPage` only when the same questions and answers are visible on the page.

## Content
- One `<h1>` that contains the main keyword. Subheads are `<h2>`.
- Follow the blog layout: hero, 3-bullet Quick take, subheads, pull quote, "What this means for you" box, original graphics.
- Target one primary keyword and two or three related phrases from the keyword map. Use the primary keyword in the title, H1, first 100 words, one H2, and the image alt text.
- Every image has descriptive `alt` text, `width` and `height`, and `loading="lazy"` below the fold. Hero images are WebP.
- Link to at least two related posts and one product page (for example `/distribution`, `/split-sheets`, `/ipi-guide`, `/style-generator`). Add a link back to the new post from one or two older related posts.
- Cite sources with links. Dates, numbers, and quotes match the source.
- Brand rules: no em dashes, the brand is plai/PLAI, human and AI working together (never human vs AI), no store partner names, no "Suno" in site UI copy (fine inside article text).

## After it ships
- Each post gets a promo video. Link the post in the Instagram and Facebook captions.
- In Search Console, use URL Inspection on the new URL and click Request indexing.
