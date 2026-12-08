# Bástya

Website for **Bástya Terápiás Közösségi Alapítvány** ([bastyaalapitvany.hu](https://www.bastyaalapitvany.hu)): a Hungarian community foundation supporting people through difficult life situations, addiction, and related challenges. The site covers the foundation’s mission, events, gallery, donation info, contact, and legal pages. Hungarian is the site language throughout.

Content for events and the photo gallery is managed in EmDash CMS; the rest of the marketing pages live as Astro routes in this repo.

## Tech stack

- [Astro](https://astro.build) — site framework
- [TypeScript](https://www.typescriptlang.org) — typed app code
- [Node.js](https://nodejs.org) — local toolchain
- [EmDash](https://emdashcms.com) — CMS for events and media
- [emdash-plugin-media-gallery](https://www.npmjs.com/package/emdash-plugin-media-gallery) — multi-image Fotógaléria field in EmDash
- [Cloudflare Workers](https://developers.cloudflare.com/workers/) — hosting
- [Cloudflare D1](https://developers.cloudflare.com/d1/) — EmDash database
- [Cloudflare R2](https://developers.cloudflare.com/r2/) — EmDash media and static images
- [Wrangler](https://developers.cloudflare.com/workers/wrangler/) — local preview and deploy
- [Web3Forms](https://web3forms.com) — contact form delivery
- [GitHub Actions](https://github.com/features/actions) — deploy Worker on push to `main`
- [Tailwind CSS](https://tailwindcss.com) — styling
- [React](https://react.dev) — interactive islands when needed
- [Rackhost](https://www.rackhost.hu) — domain hosting
- [YouTube](https://www.youtube.com) — video embeds
- [Stripe](https://stripe.com) — payments
- [Quicksand](https://fonts.google.com/specimen/Quicksand) — site font

## Project structure

```text
/
├── astro.config.mjs          # Astro + EmDash + React + Tailwind config
├── wrangler.jsonc            # Workers bindings (D1, R2, cron)
├── package.json
├── tsconfig.json
├── emdash-env.d.ts           # Generated EmDash content types
├── src/
│   ├── components/           # Shared UI (Button, Navigation, Footer, …)
│   │   └── blocks/           # EmDash block renderers (galleries, lightbox)
│   ├── layouts/
│   │   └── Layout.astro
│   ├── pages/                # File-based routes
│   │   ├── index.astro
│   │   ├── kapcsolat.astro
│   │   ├── adomanyozas.astro
│   │   ├── galeria.astro
│   │   ├── afsz.astro, adatkezelesi-tajekoztato.astro, impresszum.astro
│   │   ├── esemenyek/        # Upcoming / past / [slug] event pages
│   │   ├── bemutatkozas.astro, beszamolok-palyazatok.astro
│   │   └── dev/components.astro  # Component catalog (not in main nav)
│   ├── plugins/              # EmDash plugins (body-button)
│   ├── scripts/              # Helpers (events, gallery loader, site metadata, …)
│   ├── worker.ts             # Workers entry (fetch + scheduled publishing)
│   ├── styles/
│   │   └── global.css        # Tailwind v4 @theme tokens + base styles
│   └── live.config.ts        # EmDash live collection loader
└── .env                      # Local secrets (gitignored)
```

### Main routes

| Path | Page |
| --- | --- |
| `/` | Home |
| `/bemutatkozas` | About |
| `/beszamolok-palyazatok` | Reports & grants |
| `/esemenyek/jovobeli` | Upcoming events |
| `/esemenyek/lezajlott` | Past events |
| `/esemenyek/[slug]` | Event detail (CMS) |
| `/galeria` | Photo gallery (CMS: `gallery_images`) |
| `/kapcsolat` | Contact |
| `/adomanyozas` | Donations |
| `/afsz`, `/adatkezelesi-tajekoztato`, `/impresszum` | Legal |
| `/_emdash/admin` | EmDash admin UI |
| `/dev/components` | Component catalog (dev only) |

## Run locally

### Prerequisites

- Node.js **22.16+**
- npm

### Setup

1. Clone the repo and install dependencies:

```sh
npm install
```

2. Create a `.env` in the project root (required by EmDash):

```sh
EMDASH_ENCRYPTION_KEY=your-local-encryption-key
```

Use a stable local value. Changing it later can break existing encrypted plugin settings in the local D1 database.

3. Start the dev server:

```sh
npm run dev
```

Then open:

- Site: [http://localhost:4321](http://localhost:4321)
- Admin: [http://localhost:4321/_emdash/admin](http://localhost:4321/_emdash/admin)

Prefer `localhost` over `127.0.0.1` for EmDash passkey / magic-link login.

### Commands

| Command | Action |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Start the Astro + EmDash dev server |
| `npm run build` | Build the production site into `./dist/` |
| `npm run deploy` | Deploy **production** to Cloudflare (`npm run build` first if `dist/` is stale) |
| `npm run deploy:preview` | Deploy an isolated Cloudflare **Preview** for the current git branch |
| `npm run preview` | Preview the production build locally |
| `npm run astro …` | Run Astro CLI helpers (`astro check`, etc.) |

### Deploy (GitHub → Cloudflare)

**Production** — pushes to **`main`** run [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): `npm ci`, `npm run build`, then `wrangler deploy`. That updates the live Worker on `bastyaalapitvany.hu`.

**Branch / PR Previews** — open or update a pull request and [`.github/workflows/preview.yml`](.github/workflows/preview.yml) runs `wrangler preview` against isolated resources (`bastya-preview` D1, `bastya-media-preview` R2). It comments the Preview URL on the PR and deletes the Preview when the PR closes. Locally, after `npm run build`:

```sh
npm run deploy:preview
```

Do **not** run `npm run deploy` from a feature branch — that overwrites production.

Add these [repository secrets](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions) on GitHub (**Settings → Secrets and variables → Actions**):

| Secret | Purpose |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | API token with **Edit Cloudflare Workers** (and **D1 Edit** if you later run `emdash migrate` in CI) |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID |

Create the token under [Cloudflare API tokens](https://dash.cloudflare.com/?to=/:account/api-tokens); scope it to this account and worker where possible.

One-time Worker setup (not stored in the repo):

- `npx wrangler secret put EMDASH_ENCRYPTION_KEY` — same value you use locally; required for encrypted plugin settings in production.
- `npx wrangler preview base-config secret put EMDASH_ENCRYPTION_KEY` — same key for new Previews (Base config is copied into each Preview at creation).
- Production D1 (`bastya`) and R2 (`bastya-media`) come from the top-level `wrangler.jsonc` bindings. Preview uses separate `bastya-preview` / `bastya-media-preview` resources so CMS data and media stay isolated.

EmDash applies pending DB migrations on the first request after deploy (`auto` mode). For apply-before-traffic pipelines, see [EmDash core migrations](https://docs.emdashcms.com/deployment/core-migrations/). Preview CMS starts empty until you seed or edit content there.

### Notes

- Local CMS content and media live in Wrangler's local D1 and R2 state under `.wrangler/` (gitignored). `npm run dev` does not read the old `data.db` or `uploads/` files.
- Public SEO URLs (canonical, Open Graph, sitemap, robots) use `https://www.bastyaalapitvany.hu` from `astro.config.mjs` / `src/scripts/site.ts`. Keep local EmDash login on `localhost`; do not point `EMDASH_SITE_URL` at production while developing.
- Theme colors and fonts are defined in `src/styles/global.css` (Tailwind v4 `@theme`). Do not invent off-theme colors or alternate font families.
- The component catalog at `/dev/components` should stay out of the main navigation; update it when adding or changing UI components.
- **Kapcsolat / Web3Forms:** the browser posts straight to Web3Forms using `WEB3FORMS_ACCESS_KEY` in `src/scripts/site.ts` (delivers to `info@bastyaalapitvany.hu`). The key is meant to be public. The script sends the form in the background, so the page shows an inline success/error message instead of Web3Forms' thank-you page; without JavaScript the form falls back to a normal post that returns to `/kapcsolat` (`redirect`). Spam is filtered with the `botcheck` honeypot. Do not proxy it through the Worker: the free plan rejects server-side requests.
