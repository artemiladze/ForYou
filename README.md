# ForYou

A procedural terminal-style bouquet of lilies. Static HTML, CSS and JavaScript; no runtime dependencies, analytics or sound. Font and license are bundled locally.

## Local preview

Requires Node.js 22 or later. No npm install is needed.

```sh
npm start
```

Open http://127.0.0.1:4173/.

## Build and checks

```sh
npm run check
npm test
npm run build
```

The production output is `dist/`. All resource paths are relative and work under `/ForYou/`.

## GitHub Pages

Select Settings → Pages → Source → GitHub Actions. Every push to `main` runs checks, builds the eight allowlisted production files and publishes `dist/` using `.github/workflows/pages.yml`. The workflow can also be run manually.

Reference video, QA screenshots, local tools and build output are excluded from the repository. Only the production allowlist is deployed.
