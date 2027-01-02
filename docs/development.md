# Development and deployment

## Local checks

Use Node.js 24 and npm, matching the Pages workflow. Run commands from the repository root. Generated assets are checked in.

```sh
npm ci
npm run dev
```

Stop the development server or use a second terminal for validation.

```sh
npm test
npm run narration:check
npm run lint
npm run build
```

The Node tests cover round trips, transformed ray picking, label visibility, gesture classification, framing, feature identification, label selections, speech decisions and preference migration. The [core suite](../tests/core.mjs) also checks Planetcraft. Follow the [narration guide](../scripts/narration/README.md) for catalog changes and audio generation. The build runs TypeScript and Vite.

## Production domain

[GitHub Pages](../.github/workflows/pages.yml) publishes the validated **dist/** artifact on main, including merged Studio proposals. Keep Settings → Pages → Source set to GitHub Actions. Use the existing Pages workflow on main for recovery. No CNAME file is needed.

1. In GitHub account Settings → Pages, add `littleatlas.io` for verification. Add the exact TXT challenge GitHub displays in Cloudflare DNS, verify it in GitHub and retain that TXT record.
2. In the little-atlas repository open Settings → Pages → Custom domain. Enter `littleatlas.io` and save before pointing traffic at Pages.
3. In Cloudflare → littleatlas.io → DNS → Records, replace conflicting web records for `@` and `www` only. Add four **DNS only** A records at `@`, one each for `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`. Remove conflicting apex AAAA records or use [GitHub’s current IPv6 set](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Set one **DNS only** CNAME at `www` to `fullstackraven.github.io` without a path. Keep mail, verification and Studio records intact. Do not add a wildcard or separate redirect rule.
4. Wait for the Pages DNS check and certificate, then enable **Enforce HTTPS**. Verify that both HTTP and HTTPS on www reach the HTTPS apex and that Studio still requires Access. Update Studio’s public links only after these checks.

The canonical URL identifies the public site. Runtime assets, manifest start and scope, registration, lazy modules and offline keys resolve from the current directory. Identity defaults to the resolved start URL. The same artifact runs at the repository subdirectory and at the apex. Hash routes stay within that directory. Moving origins gives each browser a fresh installation with separate preferences, welcome state, Planetcraft worlds and caches. Install from the new origin and let offline preparation finish. Old installed copies can still serve cached content. Removing old site data may lose old worlds.

## Offline and device checks

Use a production build with `npx vite preview` on localhost or an HTTPS deployment. Use a separate test profile to avoid disturbing saved planets. See [offline behavior](architecture.md#offline-behavior).

1. Check the welcome and its reading. Start preparation, interrupt the network and enter Explore. Restore connectivity and confirm the worker resumes with missing files only. Early entry does not indicate completion.
2. After automatic entry on a fresh run, close the app. Disable Wi-Fi and cellular data, then relaunch. Open a previously unvisited city gallery and a science lesson. Play an identification and a long reading, change measurement units and play the alternate reading. Try Planetcraft and reopen a saved world.
3. Restore connectivity. Remove one prepared resource in developer tools and relaunch. Check that only the missing file is fetched. Deploy a shell-only change and confirm the library remains intact. Repeat with a changed educational asset and verify its new revision.

Check audio, gestures, safe areas, memory use and WebGL restoration on physical phones and tablets. Test sensor permissions in both orientations against a known heading. [Apple’s status bar documentation](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariHTMLRef/Articles/MetaTags.html) describes launch-time status bar styles. Installed iOS controls the native status text and may retain launch colors even when the page and Safari toolbar change. Test installed and browser modes separately.

## Regenerating assets

### Maps and countries

Use the [map inputs](assets-and-credits.md#map-inputs) for the exact archives, filenames and extraction paths. Start with `python scripts/maps.py` (Pillow and NumPy). This also generates the region lookup.

Run `python scripts/water.py` after extracting these files and the original HYP raster. It requires Pillow, NumPy and pyshp (tested with 3.2.0). Run `python tests/water.py` to check water coverage. The shader composites the water channels after terrain blending at the same geographic coordinates, with no displacement or extra meshes. These features are visual only. At 3–10× an extra grayscale band gradually restores fine hillshade from the 10800 × 5400 source, excluding water. The terrain generator softens extreme light and dark values before encoding. There is no change in vertical scale. At maximum zoom the source resolution still limits shoreline and mountain detail.

With the Earth styles inputs in place, run `python scripts/styles.py`, `python scripts/models.py` and `python scripts/countries.py` with the same source directory. The additional build-time Python dependencies are SciPy (tested 1.17, BSD-3-Clause) and Shapely (tested 2.2, BSD-3-Clause). The app ships only the outputs. Rebuild the catalog and polygons together.

### Metadata and artwork

From the repository root, use an empty /tmp/meta directory. Extract npm archives for world-countries@5.1.0 and flag-icons@7.10.0 into /tmp/meta/world and /tmp/meta/flags respectively, retaining the package subdirectories. Install @resvg/resvg-js@2.6.2 (MPL-2.0, development only) under /tmp/meta. Run `NODE_PATH=/tmp/meta/node_modules node scripts/metadata.cjs`, then `python scripts/flags.py` and `python scripts/locators.py` with Pillow and NumPy. Keep both upstream license files with the outputs. The flat illustration is earth.webp resized to 700 × 350 using Pillow WebP quality 85. No new runtime package is required.

Run `node scripts/postcards.mjs` to regenerate the scripted destination illustrations. Generate the ten solar illustrations with `python scripts/worlds.py` using NumPy, SciPy and Pillow.

### Plate raster

Use the exact [credited PB2002 revision](assets-and-credits.md#plate-data) with Pillow, NumPy and SciPy.

```sh
python scripts/plates.py /path/to/tectonicplates/GeoJSON/PB2002_plates.json /path/to/tectonicplates/original/PB2002_poles.dat.txt
```

## Maintaining the documentation

Keep the root README focused on introducing Little Atlas. Update it when the project’s identity, principal capabilities or basic setup changes. Put implementation details in the relevant guide, scientific methods and licensing in their authoritative references, and temporary decisions and validation results in the pull request.
