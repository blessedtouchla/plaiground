# Featured player list

`data/featured-player.json` is the list for the site mini player and the `/featured` page.

An empty array keeps the mini player hidden. Do not add placeholder songs.

Each item:

```json
{
  "artist": "Artist name",
  "title": "Song title",
  "spotify_track_url": "https://open.spotify.com/track/TRACK_ID",
  "release_date": "2026-11-01",
  "label_class": "Human"
}
```

`label_class` may be `Human`, `AI-assisted`, `Fully AI`, or `null`. When it is `null`, the player hides the label chip for that track.

`spotify_track_url` must be an official Spotify track URL. The player turns that into `https://open.spotify.com/embed/track/TRACK_ID`.

Test songs belong only in `lib/fixtures/featured-player.json`.
