# Daywell

A dark, mobile-first wellness tracker for the semester. Built with React, TypeScript, and Vite. User records live in IndexedDB on the device; there is no backend or login. A versioned service worker updates the app shell and caches previously loaded app assets.

## Local development

```sh
npm install
npm run dev
```

## GitHub Pages

The Vite base path is configured for `/wellness-tracker/`. A GitHub Actions workflow builds `dist` and publishes it to Pages on every push to `main`.

## Backup

Use **Export backup** at the bottom of Today to download your settings and logs as JSON. Use **Import** to restore a v1 or v2 backup on this device. Gemini API keys are excluded from backups.

## Initial gym week

Planned gym days are Monday, Wednesday, and Friday. The Gym tab includes exercise presets and logs sets, reps, and weight.

## Gemini photo features

Paste a Gemini API key into Settings on each device. The key stays in that device's IndexedDB and is not included in backups or the repository. Photo requests use `gemini-3.5-flash-lite`; images are resized and compressed in the browser before being sent directly to Gemini. Manual logging remains available when AI is unavailable or quota is reached.
