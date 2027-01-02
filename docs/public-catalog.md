# Public catalog pages

`scripts/export-public-catalog.js` reads approved and delivered releases from the account store when `DATABASE_URL` is set. Each exported row has only:

- title
- artist
- release_date
- cover_url
- store_links

No emails, payout info, user ids, or internal notes. A cover URL that points at a private bucket is left empty, and the release page shows `Cover: Data unavailable`.

Without `DATABASE_URL`, the export writes `{ "releases": [] }`.

`scripts/build-catalog-html.js` writes crawlable HTML from:

- `/data/featured-player.json` for featured songs, release pages, and artist pages
- `/data/public-catalog.json` for any other approved and delivered release
- `/data/siqa-chart.json`, `/data/siqa-rnb.json`, `/data/siqa-country.json`, `/data/siqa-gospel.json` for chart lists

Run:

```
npm run catalog:html
```

The featured page, homepage featured row, and chart lists keep their existing JavaScript. The script puts the same public data into the HTML so a crawler can read it without JavaScript.

`GET /api/tonegrid/releases` still needs a signed-in session and returns only that account's catalog. The public list is the build-time export, not that endpoint. A new `api/` function was not added because the deploy already uses the 12-function limit.
