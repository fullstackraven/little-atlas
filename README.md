# little-atlas
A beautifully crafted, interactive 3D educational globe for children. Explore Earth, discover continents and oceans, and develop geographic understanding through hands-on learning.

## Stage 1R

Use Node 24 and npm. Run `npm ci` then `npm run dev`. Run `npm test`, `npm run lint` and `npm run build` before submitting changes. The build includes strict TypeScript checking. Test the production service worker with `npx vite preview` on localhost.

Publish **dist/** as a static site over HTTPS. In Cloudflare Pages use the command `npm run build` with output directory `dist`. GitHub Pages uses the [deployment workflow](.github/workflows/pages.yml) on every push to main. Keep Settings → Pages → Source set to GitHub Actions. To redeploy, select Actions → Deploy Little Atlas to GitHub Pages → Run workflow and choose main. The Vite base, service worker scope and manifest start URL are relative, so a repository subdirectory works. No keys or runtime services are needed. Allow the first online visit to finish caching before going offline. Workbox precaches the shell, local font, icons and maps, activates updates automatically and removes outdated caches. Reload to use the latest shell.

### Design

- A single full-viewport scene stays mounted behind the floating interface. Its demand loop stops when Explore is inactive. Drag, zoom or use navigation keys to fade the welcome card. Reset restores it. Only viewport dimensions and safe areas affect the initial sphere framing. The map tile switches terrain directly. Settings also controls the independent outlines.
- Preferences use little-atlas.v2 in localStorage. On the first read, v1 labels true becomes Always visible and false becomes Off. Valid compass, layer, motion and rotation choices carry over. New sessions without saved preferences start with Tap to reveal, speech and compass enabled. Reduced motion follows the OS until explicitly set. Learn and Discover are introductions only.
- React Three Fiber uses one orthographic camera, a 128 × 80 sphere and a shader sampling three aligned textures. Demand rendering, a capped pixel ratio and direct DOM label updates keep animation outside React state. WebGL 2 is required.
- Drag or swipe to rotate, pinch or scroll to zoom, and double-tap or double-click to center and zoom. With the globe focused use arrow keys, +, - and Home. Tap the compass for north up. Quaternion rotation avoids pole singularities. At a pole the projected north arrow disappears. Zoom is limited to 3.6×.
- Geographic coordinates are degrees north and east. Local +Y is north, +Z is (0°, 0°), and +X is (0°, 90° E). The sphere UV seam is at the antimeridian. The ray intersection is transformed back to sphere-local space before geographic conversion. All layer combinations use this geometry. Front-facing label anchors are projected with an edge margin and collision check. Always visible uses a single reference anchor per feature and hides anchors beyond the limb, outside the viewport or behind higher-priority labels. Tap to reveal anchors the name at the local point touched (at the axis for poles). The latest selection wins a collision. Tapping another part of the same feature hides its name. Selections exist only in memory and clear on Off or reload.
- A single pointer event path delays selection 350 ms to distinguish a double-tap. Only a tap with a sphere intersection can trigger identification. Web Speech requests just the English name, preferring a local English voice. New requests cancel older ones. Turning speech off leaves visual labels available. Speech may be blocked by browser activation requirements, missing voices or device settings. The system voice may use the network. Offline speech is not guaranteed.

### Maps and licenses

[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) data is public domain. All three sources are 1:50 million. Download and extract the following files to /tmp to regenerate the committed textures with `python scripts/maps.py` using Pillow and NumPy. No Python dependencies are required to build or run the app.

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

Nunito is bundled via Fontsource under the SIL Open Font License. The license is included in public. Interface icons use Lucide under its ISC and MIT terms.

### Verification

The Node tests cover round trips, transformed ray picking, label visibility, gesture classification, framing, feature identification, label selections, speech decisions and preference migration. Chromium with software WebGL was used to check initial rendering, layer combinations, mouse and emulated touch gestures, compass reset, navigation, responsive layouts, preference retention and offline reload from a subdirectory. Speech requests were intercepted in the browser checks. Before release, check actual voice output and availability, Safari, standalone installation, safe areas, memory use, WebGL restoration and gesture performance on physical iPhones, iPads and Android devices. No device frame-rate target has been measured.
