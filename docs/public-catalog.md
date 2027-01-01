# Public catalog pages

`scripts/build-catalog-html.js` writes crawlable HTML from files the frontend can already read:

- `/data/featured-player.json` for featured songs, release pages, and artist pages
- `/data/siqa-chart.json`, `/data/siqa-rnb.json`, `/data/siqa-country.json`, `/data/siqa-gospel.json` for chart lists

Run:

```
node scripts/build-catalog-html.js
```

The featured page, homepage featured row, and chart lists keep their existing JavaScript. The script puts the same public data into the HTML so a crawler can read it without JavaScript.

## What is missing for every approved, delivered release

There is no public read of the full approved and delivered catalog without changing `api/`.

- `GET /api/tonegrid/releases` needs a signed-in session and returns only that account's catalog.
- `/releases` and `/song.html` are signed-in catalog pages.
- `/data/released-on-plaiground.json` ships as `{ "tracks": [] }`.
- Cover art is not in `/data/featured-player.json`. Release pages show `Data unavailable` for the cover.

Needed later, without inventing data: a public GET that returns only approved releases with a delivery date, and only when the artist opted in to a public listing. Each row needs artist, title, cover URL, release date, and streaming links when they exist.

Until that endpoint exists, public release pages are generated only from the featured list.
