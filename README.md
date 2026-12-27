# little-atlas
A beautifully crafted, interactive 3D educational globe for children. Explore Earth, discover continents and oceans, and develop geographic understanding through hands-on learning.

## Stage 1.2

Use Node 24 and npm. Run `npm ci` then `npm run dev`. Run `npm test`, `npm run lint` and `npm run build` before submitting changes. The build includes strict TypeScript checking. Test the production service worker with `npx vite preview` on localhost.

Publish **dist/** as a static site over HTTPS. In Cloudflare Pages use the command `npm run build` with output directory `dist`. GitHub Pages uses the [deployment workflow](.github/workflows/pages.yml) on every push to main. Keep Settings → Pages → Source set to GitHub Actions. To redeploy, select Actions → Deploy Little Atlas to GitHub Pages → Run workflow and choose main. The Vite base, service worker scope and manifest start URL are relative, so a repository subdirectory works. No keys or runtime services are needed. Allow the first online visit to finish caching before going offline. Workbox precaches the shell, local font, icons and maps, activates updates automatically and removes outdated caches. Reload to use the latest shell.

### Design

- A single full-viewport scene stays mounted behind the floating interface. Its demand loop stops when Explore is inactive. Drag, zoom or use navigation keys to fade the welcome card. Reset restores it. Only viewport dimensions and safe areas affect the initial sphere framing. The map tile switches terrain directly. Settings also controls the independent outlines.
- Preferences use little-atlas.v2 in localStorage. On the first read, v1 labels true becomes Always visible and false becomes Off. Valid compass, layer, motion and rotation choices carry over. New sessions without saved preferences start with Tap to reveal, speech and compass enabled. Reduced motion follows the OS until explicitly set. Learn and Discover are introductions only.
- React Three Fiber uses one orthographic camera, a 256 × 160 sphere and a shader sampling aligned textures. Demand rendering, a capped pixel ratio and direct DOM label updates keep animation outside React state. WebGL 2 is required.
- Drag or swipe to rotate, pinch or scroll to zoom, and double-tap or double-click to center and zoom. With the globe focused use arrow keys, +, - and Home. Tap the compass for north up. Quaternion rotation avoids pole singularities. At a pole the projected north arrow disappears. Magnification runs from 1× to 12× (previously 3.6×). The orthographic camera stays fixed at Z = 100,000 with near/far planes at 1 and 200,000. Only sphere scale changes for magnification. The initial pinch midpoint or wheel cursor on Earth determines an anchor. A quaternion correction holds it steady until it reaches the limb on zoom-out. Drag sensitivity follows projected radius and keyboard increments decrease with zoom.
- Geographic coordinates are degrees north and east. Local +Y is north, +Z is (0°, 0°), and +X is (0°, 90° E). The sphere UV seam is at the antimeridian. The ray intersection is transformed back to sphere-local space before geographic conversion. All layer combinations use this geometry. Front-facing label anchors are projected with an edge margin and collision check. Always visible uses a single reference anchor per feature and hides anchors beyond the limb, outside the viewport or behind higher-priority labels. Tap to reveal anchors the name at the local point touched (at the axis for poles). The latest selection wins a collision. Tapping another part of the same feature hides its name. Selections exist only in memory and clear on Off or reload.
- A single pointer event path delays selection 350 ms to distinguish a double-tap. Only a tap with a sphere intersection can trigger identification. See narration below.

### Maps and licenses

[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) data is public domain. The original three sources are 1:50 million. Download and extract the following files to /tmp to regenerate the committed textures with `python scripts/maps.py` using Pillow and NumPy. No Python dependencies are required to build or run the app.

- [Land polygons](https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_land.zip) — ne_50m_land.shp.
- [Natural Earth II with shaded relief and water](https://naturalearth.s3.amazonaws.com/50m_raster/NE2_50M_SR_W.zip) — NE2_50M_SR_W.tif.
- [Cross-blended hypsometric tints with shaded relief and water](https://naturalearth.s3.amazonaws.com/50m_raster/HYP_50M_SR_W.zip) — HYP_50M_SR_W.tif.

Both 10800 × 5400 rasters are resampled to 4096 × 2048 equirectangular maps. A land mask, water-color test and blurred coastal bands separate land and shallows. Land cover is recolored into greens, sand and ice. The relief map blends in elevation tints and boosts local contrast in the published hillshade. Stage 1R raises fine interior hillshade contrast from 430 to 640 (1.49×) and adds a broader 5–16 pixel contrast band to emphasize plateaus. The extra contrast fades at the coastline. The basic map, water treatment and outlines remain unchanged. This is an illustrated representation of relief with **no geometric vertical exaggeration**. A uniform interpolates the two WebP maps in place.

A grayscale PNG provides independent cream outlines over either map. It rasterizes the land polygon rings, omits tiny rings and suppresses map frame edges. Simplified shared divides are drawn in longitude and latitude in scripts/maps.py using the seven-continent convention. Europe and Asia meet along the Urals, Ural River, Caspian Sea, Greater Caucasus, Black Sea and Turkish Straits. Africa and Asia meet at Suez, and the Americas at Panama. Open water separates other land masses. No political borders or nation-based grouping are used. Divides are educational approximations. Small islands may be simplified and the outlines widen at maximum zoom.

### Geographic picking

The same build script calls `scripts/regions.py` to rasterize the Natural Earth land polygons and shared divides above at 4096 × 2048. The precached `regions.bin` contains a row index and run-length encoded feature IDs. A binary search within one row handles a tap. No runtime polygon processing or external map service is needed.

- The seven-continent convention assigns Greenland, the Caribbean and Hawaii to North America, Iceland to Europe, Madagascar to Africa and Japan and the Malay Archipelago west of New Guinea to Asia. Australia includes New Guinea, New Zealand and the wider Oceania grouping for this simplified model.
- Ocean partitions are educational approximations defined by the vertices in `scripts/regions.py`. The Southern Ocean begins at 60° S. The Arctic follows roughly 66° N with adjustments through Davis Strait and the Greenland and Norwegian seas. Atlantic and Pacific waters meet at Panama and near 67° W south of Cape Horn. The Atlantic and Indian meet at 20° E south of Africa. Indian and Pacific waters divide through Southeast Asia, Torres Strait and near 147° E south of Tasmania. The Pacific wraps across ±180°. Marginal seas are grouped with the adjacent basin. Inland waters use the surrounding land region where the land mask includes them.
- The last four degrees of latitude around each pole take precedence. Narrow straits, small islands and taps very near a coastline or divide can resolve to a neighboring region at this resolution. This is a teaching aid for 14 names, without country boundaries.

### Regional water and relief

Natural Earth public-domain data requires no attribution. Download these additional 1:10 million archives and extract their contents into /tmp/hydro. The versions below refer to the VERSION files in the archives.

- [Lakes and reservoirs 5.0.0](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_lakes.zip) supplies polygons and island holes. The Aral Sea shows the split North and South remnants from the November 2021 dataset, not a current water-level estimate. Natural Earth does not specify an observation year for those records. Kati Thanda–Lake Eyre has a paler, translucent fill indicating intermittent water.
- [Rivers and lake centerlines 5.0.0](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_rivers_lake_centerlines.zip) supplies river paths. Lake centerlines and canals are excluded. River widths are exaggerated for readability and opacity varies by rank and intermittency. Rivers fade in from 1× to 4×. Small tributaries and seasonal variations are generalized.
- [Ocean 5.1.1](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_ocean.zip) provides the Caspian Sea and Lake Maracaibo shorelines, which the lake file omits. The processing windows select portions of this water mask, without drawing new shores.

Run `python scripts/water.py` after extracting these files and the original HYP raster. It requires Pillow, NumPy and pyshp (tested with 3.2.0). Run `python tests/water.py` to check water coverage. The shader composites the water channels after terrain blending at the same geographic coordinates, with no displacement or extra meshes. These features are visual only. At 3–10× an extra grayscale band gradually restores fine hillshade from the 10800 × 5400 source, excluding water. The terrain generator now softens extreme light and dark values before encoding. There is no change in vertical scale. At maximum zoom the source resolution still limits shoreline and mountain detail.

### Narration and asset budget

All 14 names are original AI-generated speech created for Little Atlas using OpenAI Sound and one library voice. These are generated outputs under the applicable OpenAI terms, with no third-party recording or separate sample attribution. Preserve the AI disclosure when distributing the app. Clips were split from one performance, trimmed, faded at the edges and encoded to 32 kHz mono MP3 at 80 kbps. The numeric region IDs index the file list in `src/globe/speech.ts`. Replace recordings in `public/audio/geography/{continents,oceans,poles}` using the same names and a consistent, unaccompanied American English reading.

Web Audio decodes one local clip on demand. New selections stop active playback and invalidate pending decodes. A missing or unplayable clip falls back to available local English Web Speech voices, favoring US English and enhanced voices, at 0.93 rate and normal pitch. The service listens for voice list changes. No online voice is explicitly selected. Voice availability, user activation and offline support vary by browser and OS. Muting names or disabling labels stops playback.

| Asset | Dimensions | File size |
| --- | --- | ---: |
| Basic Earth | 4096 × 2048 | 1.31 MiB |
| Physical relief | 4096 × 2048 | 1.76 MiB |
| Outlines | 4096 × 2048 | 358 KiB |
| Lake and river mask | 8192 × 4096 | 737 KiB |
| Fine relief | 8192 × 4096 | 1.87 MiB |
| 14 MP3s | 1.52 seconds each | 222 KiB total |

The Workbox precache estimate grew from 4.74 MiB to 7.53 MiB (about 2.8 MiB extra before HTTP compression). Outline and fine relief textures use one GPU channel, water uses two. Water uses mipmaps. The fine relief band is only visible at closer range and uses linear filtering without mipmaps. Where bitmap resizing is supported the new textures target 6144 pixels wide for coarse pointers or 4096 when reported memory is at most 4 GB, subject to GPU limits. Other devices use up to 8192 pixels. Estimated texture storage including mipmaps is 125, 162 or 213 MiB respectively, excluding decoded browser images, framebuffers and driver overhead. These are storage calculations, not measured device memory usage.

Nunito is bundled via Fontsource under the SIL Open Font License. The license is included in public. Interface icons use Lucide under its ISC and MIT terms.

### Verification

The Node tests cover round trips, transformed ray picking, label visibility, gesture classification, framing, feature identification, label selections, speech decisions and preference migration. Chromium with software WebGL was used to check initial rendering, layer combinations, mouse and emulated touch gestures, compass reset, navigation, responsive layouts, preference retention and offline reload from a subdirectory. Checks included offline Web Audio playback, regional zoom and the Great Lakes in both layers. Node tests simulate missing audio, interruption and delayed speech voices. Before release, check actual voice output and availability, Safari, standalone installation, safe areas, memory use, WebGL restoration and gesture performance on physical iPhones, iPads and Android devices. No device frame-rate target has been measured.
