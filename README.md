# Daywell

A dark, mobile-first wellness tracker for the semester. Built with React, TypeScript, and Vite. User records live in IndexedDB on the device; there is no backend or login.

## Local development

```sh
npm install
npm run dev
```

## GitHub Pages

The Vite base path is configured for `/wellness-tracker/`. A GitHub Actions workflow builds `dist` and publishes it to Pages on every push to `main`.

## Backup

Use **Export backup** at the bottom of Today to download your settings and logs as JSON. Use **Import** to restore a previous backup on this device.

## Initial gym week

Planned gym days are Monday, Wednesday, and Friday. The exercise plan will appear in the Gym phase of the build.
