# PLAIGROUND Media: AI tool demo package

Prepared Jan 1, 2027 (PT). Target: the `plaigroundmedia/` folder of https://github.com/blessedtouchla/plaiground.
Package root: `/workspace/plaigroundmedia-tool-demos/`. A machine-readable copy is in `manifest.json`. Sizes use decimal MB (1 MB = 1,000,000 bytes).

## Build notes

- Keep AI MUSIC. Fill its Tools section at https://plaigroundmedia.com/ai-music.html#tools, currently "Coverage coming soon", with AI Music Tools. Put Google Lyria first, followed by Suno.
- Add **AI MEDIA** after AI MUSIC for AI film and media tools. Suggested menu: HOME, COVERAGE, AI MUSIC, AI MEDIA, INTERVIEWS, ABOUT, PRESS.
- Each card needs the tool name, one-line description, source link, demo video, and poster. Cards without a packaged video show **Demo coming soon**.
- Keep the site dark. Copy should be plain, with no em dashes, hype, or prices. Present PLAIGROUND Media as reporting on these tools.
- Victoria explicitly asked for these tools, starting with Google Lyria ("Lydia" in voice dictation), with demo videos for music and film tools.

## File format

- 11 clips: 9 main tool cards and 2 alternates. All are H.264 MP4, yuv420p, 720x1280, 30 fps, with audio removed and faststart enabled. Each video has a matching JPG poster.
- Media total: **22.34 MB**, comprising 21.45 MB of video and 0.89 MB of posters.
- Use `<video muted autoplay loop playsinline preload="metadata" poster="...">`. Play only visible cards. Show the poster without autoplay when the visitor prefers reduced motion.
- The web copies are silent. If desired, the coder can offer an optional sound-on version made from the original files listed below, especially for the voice and music demos.

## Rights summary

- No copyrighted film footage was identified in the packaged clips, based on sampled frames from each clip and available production notes. Film titles appear only as text.
- Most clips are PLAIGROUND explainers or illustrations. Keep a short card label on the film illustrations, for example: "PLAIGROUND illustration of this technique."
- **Hold `media/ilm-deaging.mp4`** until Victoria confirms that the man in the background can appear on the website.

## AI Music Tools

### Google Lyria 4 in Flow Music

- Category: Music
- Description: Turns a hummed melody into instruments and lets musicians plan a song and edit its separate tracks.
- Source: https://blog.google/innovation-and-ai/models-and-research/google-labs/introducing-lyria-4/
- Video: `music/google-lyria-4.mp4`, 21.1 s, 3.37 MB
- Poster: `music/google-lyria-4.jpg`, 45 KB
- Original: `/workspace/plai-content/videos/2026-12-28-trend-04-google-lyria-4-flow-music.mp4`, 25.0 s, 28.46 MB. Excerpt 0.00 s to 21.11 s of the original.
- People and consent: No real person shown.
- Copyrighted film footage: none identified.
- Notes: PLAIGROUND animated explainer, not a recording of the tool. Social end card removed.
- Instagram: Published on Instagram (Zernio 6b334fd12ea3d35e89f812a6). No Instagram URL found in local files.

### Google Lyria 4 in Flow Music (alternate)

- Category: Music (alternate clip)
- Description: Builds instrumental music from an uploaded hummed melody.
- Source: https://blog.google/innovation-and-ai/models-and-research/google-labs/introducing-lyria-4/
- Video: `music/google-lyria-4-hum-demo.mp4`, 22.0 s, 4.73 MB
- Poster: `music/google-lyria-4-hum-demo.jpg`, 74 KB
- Original: `/workspace/lyria4-hum-demo/final/lyria4-hum-demo-9x16-narrated.mp4`, 56.3 s, 58.07 MB. Excerpt 0.00 s to 22.00 s of the original.
- People and consent: No real person visible; generated animated characters.
- Copyrighted film footage: none identified.
- Notes: Optional second Lyria clip. Shows generated animated characters and a Flow Music screenshot. The actual Lyria result is audio, which this muted copy does not include.
- Instagram: @plaigroundmusic: https://www.instagram.com/reel/Dhrd9d2St6V/

### Suno Spin

- Category: Music
- Description: Starts a remix from a song whose creator allows remixing.
- Source: https://www.aimusicpreneur.com/ai-tools-news/suno-spin-steer-ai-songs-with-sliders-mobile-app-december-2026/
- Video: `music/suno-spin.mp4`, 19.2 s, 2.73 MB
- Poster: `music/suno-spin.jpg`, 61 KB
- Original: `/workspace/plai-content/videos/2026-12-29-v3-suno-spin-default-remix.mp4`, 23.4 s, 21.04 MB. Excerpt 0.00 s to 19.21 s of the original.
- People and consent: No real person shown.
- Copyrighted film footage: none identified.
- Notes: PLAIGROUND animated explainer with an illustrated settings screen. Uses the latest version, v3. Social end card removed.
- Instagram: @plaigroundmusic: https://www.instagram.com/reel/Dhj3j3ehFJz/

### Suno Simple Mode

- Category: Music
- Description: Makes a song from a plain-language description of what you want to hear.
- Source: https://help.suno.com/en/articles/2462273
- Video: `music/suno-simple-mode.mp4`, 25.5 s, 0.87 MB
- Poster: `music/suno-simple-mode.jpg`, 41 KB
- Original: `/workspace/suno-tips/01-simple-mode/work/simple-mode-v2.mp4`, 43.1 s, 6.32 MB. Excerpt 0.00 s to 25.50 s of the original.
- People and consent: No real person shown.
- Copyrighted film footage: none identified.
- Notes: PLAIGROUND illustrated tutorial, not a screen recording. The plan comparison and ending promotion were removed.
- Instagram: Buffer has an Instagram post for Simple Mode. No Instagram URL found locally.

### Suno MIDI

- Category: Music
- Description: Starts a song from MIDI notes, either following them or developing them into something new.
- Source: https://suno.com/blog/MIDI-in-create
- Video: `music/suno-midi.mp4`, 16.8 s, 0.49 MB
- Poster: `music/suno-midi.jpg`, 66 KB
- Original: `/workspace/suno-midi-promo/final.mp4`, 39.0 s, 5.48 MB. Excerpt 4.47 s to 21.24 s of the original.
- People and consent: No real person shown.
- Copyrighted film footage: none identified.
- Notes: PLAIGROUND animated explainer. Uses the section that explains MIDI.
- Instagram: No Instagram URL found locally.

## AI Media: film and media tools

### Respeecher: voice

- Category: Film/Media
- Description: Refines sounds in a spoken performance, such as parts of the Hungarian dialogue in The Brutalist.
- Source: https://www.theguardian.com/film/2025/jan/20/the-brutalist-and-emilia-perezs-voice-cloning-controversies-make-ai-the-new-awards-season-battleground
- Video: `media/respeecher-voice.mp4`, 5.5 s, 1.01 MB
- Poster: `media/respeecher-voice.jpg`, 92 KB
- Original: `/workspace/plai-content/series/wait-that-used-ai/lookboard/samples/demos/demo_brutalist_technique_victoria_scene.mp4`, 5.5 s, 8.30 MB. Full original clip.
- People and consent: Victoria only. Her own face is fine.
- Copyrighted film footage: none identified.
- Notes: PLAIGROUND illustration of the technique, not Respeecher output.
- Instagram: Corresponding full reel, @plaigroundmedia: https://www.instagram.com/reel/Dgt5wHGxnqI/

### Respeecher: singing range

- Category: Film/Media
- Description: Extends a singer's range, as it did by blending two singers' vocals for Emilia Pérez.
- Source: https://www.respeecher.com/case-studies/how-respeechers-ai-voice-synthesis-technology-perfected-singing-in-emilia-p%C3%A9rez
- Video: `media/respeecher-singing-range.mp4`, 16.0 s, 1.32 MB
- Poster: `media/respeecher-singing-range.jpg`, 96 KB
- Original: `/workspace/plai-content/series/wait-that-used-ai/post-02-emilia-perez/reel/emilia-perez-reel.mp4`, 50.1 s, 48.03 MB. Excerpt 10.00 s to 26.00 s of the original.
- People and consent: No real person shown. Demo singers were AI-generated stock voices.
- Copyrighted film footage: none identified.
- Notes: Excerpt from the Emilia Pérez reel. Labeled as a similar technique, not Respeecher output. The vocal change cannot be heard when muted. Can also be linked from AI Music Tools.
- Instagram: @plaigroundmedia: https://www.instagram.com/reel/DguDlL8hpWl/

### Foundry Nuke CopyCat

- Category: Film/Media
- Description: Learns from hand-made masks to find and select parts of an image, such as the blue eyes in Dune: Part Two.
- Source: https://www.foundry.com/insights/machine-learning/untapped-potential-ml-vfx
- Video: `media/nuke-copycat-eye-color.mp4`, 7.1 s, 1.75 MB
- Poster: `media/nuke-copycat-eye-color.jpg`, 98 KB
- Original: `/workspace/plai-content/series/wait-that-used-ai/lookboard/samples/demos/demo_dune_eye_brown_to_blue.mp4`, 7.1 s, 10.33 MB. Full original clip.
- People and consent: Victoria only. Her own face is fine.
- Copyrighted film footage: none identified.
- Notes: PLAIGROUND eye-color illustration using Victoria's solo photo, not Nuke CopyCat output.
- Instagram: Corresponding full reel, @plaigroundmedia: https://www.instagram.com/reel/DgvGENysELE/

### Flawless TrueSync

- Category: Film/Media
- Description: Changes an actor's mouth movements to match newly recorded dialogue.
- Source: https://variety.com/2022/digital/news/lionsgate-fall-deepfake-f-bombs-rating-1235337017/
- Video: `media/flawless-truesync-relipping.mp4`, 12.2 s, 2.06 MB
- Poster: `media/flawless-truesync-relipping.jpg`, 99 KB
- Original: `/workspace/plai-content/series/wait-that-used-ai/post-04-fall/reel/wait-that-used-ai-04-fall-reel.mp4`, 52.8 s, 57.43 MB. Excerpt 33.20 s to 45.40 s of the original.
- People and consent: Victoria only. Her own face is fine.
- Copyrighted film footage: none identified.
- Notes: Recommended TrueSync clip. Excerpt from the published Fall reel, made with two Runway talking-video takes of Victoria's photo. Not Flawless TrueSync output; the on-screen label remains.
- Instagram: Original @plaigroundmedia reel: https://www.instagram.com/reel/Dgv2T_GSBEq/ . Later replacement with different music: Zernio 6b1a003498aeedf293ed66f6, Instagram URL not found. Both versions have identical video.

### Flawless TrueSync (alternate mockup)

- Category: Film/Media (alternate clip)
- Description: Changes an actor's mouth movements to match newly recorded dialogue.
- Source: https://variety.com/2022/digital/news/lionsgate-fall-deepfake-f-bombs-rating-1235337017/
- Video: `media/flawless-truesync-relipping-mockup.mp4`, 6.4 s, 1.62 MB
- Poster: `media/flawless-truesync-relipping-mockup.jpg`, 132 KB
- Original: `/workspace/plai-content/series/wait-that-used-ai/lookboard/samples/demos/demo_fall_relip_mockup.mp4`, 6.4 s, 13.46 MB. Full original clip.
- People and consent: Victoria only. Her own face is fine.
- Copyrighted film footage: none identified.
- Notes: Optional alternate; the original filename identifies it as a mockup. Use only one TrueSync card.
- Instagram: See the main TrueSync entry.

### ILM FLUX: de-aging

- Category: Film/Media
- Description: Captures actors without face markers or body markers, while machine learning helps artists find flaws in de-aged shots.
- Source: https://www.ilm.com/vfx/the-irishman/
- Video: `media/ilm-deaging.mp4`, 6.9 s, 1.49 MB
- Poster: `media/ilm-deaging.jpg`, 84 KB
- Original: `/workspace/plai-content/series/wait-that-used-ai/lookboard/samples/demos/demo_deage_before_after.mp4`, 6.9 s, 10.01 MB. Full original clip.
- People and consent: Victoria and another man lying down behind her. No record found of his consent for website use. HOLD until Victoria confirms.
- Copyrighted film footage: none identified.
- Notes: PLAIGROUND before-and-after illustration, not ILM output.
- Instagram: No Instagram URL found locally.

## Gaps

Show **Demo coming soon** for each of these. No clips were created for them.

| Category | Tool | Description | Source | Status | Notes |
|---|---|---|---|---|---|
| Music | ElevenLabs | Generates speech from text. | https://elevenlabs.io | Demo coming soon | Existing ElevenLabs videos are news stories. The Brutalist full reel uses ElevenLabs stock voices but is not a dedicated ElevenLabs demo. |
| Music | Udio | Lets users create, discover, and share AI-generated music. | https://udio.com | Demo coming soon | Only news coverage found. |
| Film/Media | Runway | Uses AI to cut moving subjects out of video, a task called rotoscoping. | https://variety.com/2023/artisans/news/artificial-intelligence-runway-everything-everywhere-all-at-once-1235532322/ | Demo coming soon | Runway helped make the Fall reel, but no clip demonstrates Runway itself. This covers series post 07, Everything Everywhere All at Once. Runway's product page: https://runwayml.com/product |
| Film/Media | Kling AI | Generates videos and images from text, images, and references. | https://klingai.com | Demo coming soon |  |
| Film/Media | Higgsfield | Generates AI videos and images. | https://higgsfield.ai | Demo coming soon |  |
| Film/Media | Rising Sun Pictures REVIZE | Replaces an actor's line and facial performance after filming, without a reshoot. | https://beforesandafters.com/2024/07/31/spinning-skip-bins-seamless-face-replacements-and-setting-fire-to-ryan-gosling/ | Demo coming soon | Series post 05, The Fall Guy. Only a working log remains locally. |
| Film/Media | Stunt face replacement (Rising Sun Pictures) | Puts an actor's face onto a stunt double during action scenes. | https://www.rsp.com.au/our-work/filmography/shang-chi-and-the-legend-of-the-ten-rings/ | Demo coming soon | Series post 06, Shang-Chi. |
| Film/Media | MARZ Vanity AI | Makes minor digital touch-ups to an actor's appearance. | https://www.hollywoodreporter.com/movies/movie-features/ant-man-and-the-wasp-quantumania-visual-effects-fixed-appearances-1235343142/ | Demo coming soon | Series post 08, Quantumania. |
| Film/Media | Digital characters (Rising Sun Pictures) | Combines animation and machine learning to create a fully digital character, such as Baby Thor. | https://www.rsp.com.au/our-work/filmography/thor-love-and-thunder/ | Demo coming soon | Series post 09, Thor: Love and Thunder. |
| Film/Media | Meta and CMU Surround | Turns photos into a 360-degree video that follows a chosen camera path. | https://facebookresearch.github.io/surround/ | Demo coming soon | An existing video uses the researchers' demo footage and was held back. |
| Film/Media | Insta360 and AWS Moments Pro | Takes a plain-English description and searches, storyboards, reframes, and edits raw footage. | https://store.insta360.com/product/moments-pro | Demo coming soon | An existing video uses official Insta360 footage from YouTube and was held back. |

## Series coverage

Series index: `/workspace/plai-content/captions/series-wait-that-used-ai/00-series-index.md`. Sources: `/workspace/plai-content/research/2026-12-08-ai-as-a-tool-films-sources.md`.

| Post | Result |
|---|---|
| 01 The Brutalist, voice | Packaged short demo |
| 02 Emilia Pérez, singing range | Packaged excerpt of full reel |
| 03 Dune: Part Two, blue eyes | Packaged short demo. Full reel is in PLAIGROUND Drive, `1IKlkiiXcTtcmKgNpI0eUvq43Oqz2iU0y` |
| 04 Fall, re-lipping | Packaged excerpt of full reel and an alternate mockup |
| 05 to 09 | No rendered video found locally, in PLAIGROUND Drive searches, or in the Zernio and Buffer posts checked |
| 10 Cliff Booth, re-lipping | No series demo found. A separate news video is listed below |
| 11 Late Night with the Devil | Contrast post about AI-generated art; not a tool card |
| 12 Closer | No rendered video found |

## Other files checked and not packaged

| Original file | Duration | Size | Why not packaged | People and consent | Copyrighted film footage |
|---|---:|---:|---|---|---|
| `/workspace/plai-content/videos/2026-12-28-trend-05-suno-spin-default-remix.mp4` | 23.4 s | 24.32 MB | Older Suno Spin, version 1. | Not visually reviewed in detail. | Not visually reviewed. |
| `/workspace/plai-content/videos/2026-12-29-v2-suno-spin-default-remix.mp4` | 23.4 s | 20.73 MB | Older Suno Spin, version 2. | Not visually reviewed in detail. | Not visually reviewed. |
| `/workspace/plai-content/videos/2026-12-29-motion-tools-sample.mp4` | 10.0 s | 7.58 MB | Internal sample of our Remotion video rendering setup, not a featured AI tool. | No real person in sampled frames. | None in sampled frames. |
| `/workspace/plai-content/videos/2026-12-29-news-bbno-ai-music-filter.mp4` | 24.8 s | 49.20 MB | News about a petition for streaming services to filter AI music. Not a tool demo. | Not visually reviewed. | Not visually reviewed. |
| `/workspace/plai-content/videos/voice-swap/victoria-raw-line.mov` | 7.4 s | 14.47 MB | Raw footage only. No completed voice swap found alongside it. | Victoria. Her own face is fine. | None in sampled frames. |
| `/workspace/plai-content/series/wait-that-used-ai/post-01-brutalist/reel/brutalist-reel-v2.mp4` | 34.5 s | 37.81 MB | Full Brutalist reel. Its voice demo uses ElevenLabs stock voices and is labeled as not Respeecher output. | Build notes say it uses Victoria footage. | None; build notes say no film audio or celebrity voices. |
| `/workspace/plai-content/daily-ai-music-brief/elevenlabs-dubbing-v25/elevenlabs-dubbing-v25-draft.mp4` | 44.9 s | 69.49 MB | ElevenLabs Dubbing v2.5 news video with statue and microphone visuals. Not a tool demonstration. | No identifiable real person in sampled frames. | None in sampled frames. |
| `/workspace/plai-content/daily-ai-music-brief/elevenlabs-patrick-darling/elevenlabs-patrick-darling-draft.mp4` | 60.0 s | 25.01 MB | News story about Patrick Darling and ElevenLabs. | About Patrick Darling, a real musician. Website consent not checked. | Not visually reviewed. |
| `/workspace/plai-content/film-brief/2026-12-08-sarandos-cliff-booth/final.mp4` | 53.7 s | 45.17 MB | News video about AI re-lipping, with generated illustrations. No specific tool named. | No real person identified in sampled frames; credits list generated visuals. | None in sampled frames. |
| `/workspace/plai-content/daily-ai-music-brief/google-lyria-4/out/google-lyria-4-brief-draft.mp4` | 59.4 s | 40.08 MB | Earlier Lyria 4 news draft on the same topic. | Not visually reviewed. | Not visually reviewed. |
| `/workspace/suno-style-promo/plaiground-suno-style-draft.mp4` | 91.0 s | 46.69 MB | Copyright lawsuit explainer, not a tool demo. | Not visually reviewed. | Not visually reviewed. |
| [Surround video in PLAIGROUND Drive](https://drive.google.com/file/d/15g3rIsKw-msbPu3aZOXFMyVG0PsKKQPZ) | about 60 s script | 58.7 MB | Uses Meta and CMU Surround demo footage. Website reuse permission not recorded. | Not checked; consent for people in third-party footage unknown. | Uses copyrighted third-party demo footage. Not identified as feature-film footage. |
| [Moments Pro video in PLAIGROUND Drive](https://drive.google.com/file/d/17FB-42Ab8xtNTt1GlUVLsQGv3pVneE2K) | about 60 s script | 56.4 MB | Uses official Insta360 footage from YouTube. Website reuse permission not recorded. | Includes skiing footage; website consent unknown. | Uses copyrighted third-party demo footage. Not identified as feature-film footage. |
