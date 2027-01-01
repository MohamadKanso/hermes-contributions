# Hermes Agent contributions

[Explore the contribution archive](https://mohamadkanso.github.io/hermes-contributions/) · [Mohamad Kanso’s portfolio](https://mohamadkanso.github.io/)

![37 credited commits on main](public/social.png)

## The record

Verified on 1 January 2027 against the main branch of [Nous Research’s Hermes Agent](https://github.com/NousResearch/hermes-agent).

- **37 commits** with 23 author credits and 14 co-author credits.
- **29 original proposals** contributed to merged work. Maintainers merged [one](https://github.com/NousResearch/hermes-agent/pull/119085) directly and integrated the others separately.
- **100 pull requests** submitted, including five open, 94 closed without direct merge and one merged directly.

The site links six case studies to the original submissions, code excerpts and merged changes. Each point in the diagram opens a proposal. The archive keeps the October issue and mention collections as dated background. See [how the count works](docs/audit.md) and [third-party notices](THIRD_PARTY_NOTICES.md).

## Development

Use Node 24 and install dependencies with `npm ci`. Run `npm run dev` locally, `npm test` for snapshot and filter tests and `npm run build` for the Pages bundle. GitHub Pages deploys `dist` from main.

## Refreshing the record

Keep the raw audit local. The collection scripts are `scripts/audit.mjs`, `scripts/expand-audit.mjs` and `scripts/expand-issues.mjs`. Confirm merged integration IDs and attributions in `scripts/curation.mjs` before exporting with `scripts/build-data.mjs`. Check the public JSON, computed counts, dated notes, diagram markers, tests, link preview and portfolio together before publishing.
