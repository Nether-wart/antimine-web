# Antimine Web

A browser re-implementation of [Antimine](https://github.com/lucasnlm/antimine-android) built with
React, TypeScript and Vite. It mirrors the Android game's look and feel: themes, skins, control
styles, no-guess boards, hints, the flag assistant, statistics and saved games.

## Run locally

```bash
cd web
npm install
npm run dev
```

Open the printed URL (usually <http://127.0.0.1:5173>).

## Production build

```bash
npm run build
npm run preview
```

The static site is emitted to `web/dist/` and can be deployed to any static host.

## Notes

- Everything is stored locally in the browser (`localStorage`): preferences, the current game,
  previous games and statistics. No account or network connection is required.
- The UI is available in English and Simplified Chinese; the language defaults to the browser
  locale and can be changed from the Language screen.
- Gameplay rules, number dimming, flag assistance and the no-guess generator follow the Android
  implementation in `common/src/main/java/dev/lucasnlm/antimine/common/level`.
- Skin thumbnails and tutorial artwork are copied from the Android project's resources.
