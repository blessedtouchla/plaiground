# PLAIGROUND Media

Standalone static site for [plaigroundmedia.com](https://plaigroundmedia.com). Plain HTML, CSS, and a little vanilla JavaScript. No build step. All paths are relative to this folder.

This folder is independent of the wannaplai.com site in the repo root. Do not point the existing wannaplai Vercel project at this folder, and do not change the root `vercel.json` to serve it.

## Deploy as its own Vercel project

1. In Vercel, create a new project from this GitHub repository.
2. Set **Root Directory** to `plaigroundmedia`.
3. Leave the framework preset as Other.
4. Leave the build command empty. This is a static folder.
5. Set the output directory to `.` (the `plaigroundmedia` folder itself).
6. Attach the domain `plaigroundmedia.com` (and `www` if you use it) to this project only.
7. Keep `plaigroundmedia/vercel.json` in this folder. The repo-root `vercel.json` build command belongs to the wannaplai project. This folder needs its own file so the media project does not inherit `node scripts/guard-build.js`.

After that, `/` on the new project is the PLAIGROUND Media home page.

## Local preview

From this folder:

```bash
python3 -m http.server 4173
```

Then open `http://127.0.0.1:4173/`. Local preview uses `.html` files. On Vercel, `cleanUrls` in `vercel.json` also serves `/ai-music`, `/ai-media`, `/coverage`, `/press`, `/about`, and `/interviews`.

## Press email

The press address is a single constant in `js/config.js`:

```js
PRESS_EMAIL: "press@plaigroundmedia.com"
```

Corrections currently use the same constant.

## Launch notes

- Every page sends `noindex` until the site is public.
- Interview videos stay as stills labeled Premieres Jan 1 or Premieres Jan 3 until their premiere times in `js/config.js`. Tim: `2027-01-01T16:00:00-08:00`. Megan: `2027-01-03T16:00:00-08:00`. With JavaScript off, the still stays on the page.
- `SHOW_CONFIRM_MARKERS` is `false` in `js/config.js`. Verified names and credits are in the published copy.
