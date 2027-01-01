Daywell Home Screen launch fix

Copy index.html and the public folder into the root of your existing wellness-tracker repo, replacing files with the same names. Then, from that repo folder, run:

  git add index.html public/manifest.webmanifest public/sw.js public/icon.svg
  git commit -m "Fix Home Screen app launch path"
  git push

GitHub Actions will publish the update. After the Pages deployment succeeds, remove the old Home Screen icon, open https://adarshkaral08.github.io/wellness-tracker/ in Safari, then choose Share > Add to Home Screen.

The app build passed locally with these files. This package does not contain your app data or Gemini key.
