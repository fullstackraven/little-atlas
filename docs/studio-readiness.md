# Studio readiness

Git is the source of truth. The app imports JSON through the existing atlas modules at build time. It never contacts an editor. Use Node 24 and `npm ci`. The path-keyed draft-07 JSON Schemas exported by [schemas/content.mjs](../schemas/content.mjs) are serializable. Use the trusted main-branch contract for editor forms. Run `npm run content:check` in the candidate checkout for cross-record and local file checks.

## Editing boundary

Allow only the JSON paths listed in the schema registry. Keep validation, workflows, application code and renderer inputs outside editor write access. Review generated media separately.

- `content/learn/lessons.json` determines lesson and section order. Keep IDs stable. Each lesson ID resolves to a registered trip in `topics.ts`. Sections contain plain text or a feature, hemisphere, layer or concept reference. A concept may link to an overlay or destination. Related links use lesson IDs. A new interaction needs developer review.
- The same directory holds Earth chapters and facts, narration copy, concepts, layer descriptions, model readings, regional entries, country highlights and source URLs. Preserve chapter IDs, model feature names and order, layer and world order, plate codes and fact positions. They identify diagrams, picked objects, narration or icons. Preserve measurement markers such as `[[km:12742]]` and review both unit variants. Keep spoken overrides in sync with display text.
- `content/discover/natural.json` and `profiles.json` contain ordered records, with natural places first. Arrays preserve carousel order without a generated file index. Antarctica shares its world entry. Cities share population and regional references and retain their own sources. Stations use seasonal staffing. Do not reuse or rename a published ID.
- `content/configuration.json` supplies defaults for units, globe style, Discover rows and narration speed. Stored preferences win.
- TypeScript owns trips, controls, diagram-specific labels, model geometry, calculated plate motion, unit formatting, political conventions, city ranking sentences and voice assembly. These depend on runtime state or scientific and visual relationships. The welcome text and app chrome also remain in code.

## Adding a destination

1. Append a record with a unique lowercase slug, coordinates, facts and sources in an existing category. Check arrival framing and geographic accuracy. Keep station and city fields distinct.
2. Add a matching gallery in `src/atlas/photos.json`. Include title, location, alt text, caption, credit, source and license details. Follow [asset credits](assets-and-credits.md). Verify rights and attribution manually. Existing standard galleries use numbered WebP files under `public/photography/`. Postcard galleries use `field/<id>-<first ten SHA-256 hex digits>.webp` under that directory. Supply a reviewed `public/postcards/<id>.svg` for profiles and natural entries marked `postcard: true`. The existing postcard script contains hand-authored art.
3. Run `python scripts/locators.py` with NumPy and Pillow after adding or moving a place. Review the changed `public/locators/<id>.webp`. Check the gallery, markers, rotation and arrival before publishing.
4. Run `node scripts/narration/check.mjs --pending` to inspect missing or damaged clips by hash and script. Compare hashes with the catalog's entries for recording IDs. Follow the [Kokoro workflow](../scripts/narration/README.md) to generate only pending recordings and update the manifest. Review pronunciation. Unchanged scripts reuse MP3s. The build inventories local assets with SHA-256 for the existing service worker.

## Publishing

Use a branch and PR. The **Validate Little Atlas** job runs lint, core tests, narration integrity and the production build including content validation. The existing Pages workflow publishes main. Check the offline build after preparation with the network disabled.

Before granting write access, require pull requests and the **Validate Little Atlas** check on main, block force pushes and branch deletion, and deny bypass to Studio credentials. Grant only necessary repository permissions. Enforce the path allowlist in the future publisher and independently review proposed diffs. No repository rules are changed by this PR.
