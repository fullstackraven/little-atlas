# little-atlas
A beautifully crafted, interactive 3D educational globe for children. Explore Earth, discover continents and oceans, and develop geographic understanding through hands-on learning.

## Stage 1

Use Node 24 and npm. Run `npm ci` then `npm run dev`. Run `npm test`, `npm run lint` and `npm run build` before submitting changes. The build includes strict TypeScript checking. Test the production service worker with `npx vite preview` on localhost.

Publish **dist/** as a static site over HTTPS. In Cloudflare Pages use the command `npm run build` with output directory `dist`. GitHub Pages uses the [deployment workflow](.github/workflows/pages.yml) on every push to main. Keep Settings → Pages → Source set to GitHub Actions. To redeploy, select Actions → Deploy Little Atlas to GitHub Pages → Run workflow and choose main. The Vite base, service worker scope and manifest start URL are relative, so a repository subdirectory works. No keys or runtime services are needed. Allow the first online visit to finish caching before going offline. Workbox precaches the shell, local font, icons and maps, activates updates automatically and removes outdated caches. Reload to use the latest shell.

### Design

- React manages navigation, a modal native dialog, settings and the reusable Earth panel. Six options live in little-atlas.v1 in localStorage. Reduced motion follows the OS until explicitly set. Learn and Discover are introductions only.
- React Three Fiber uses one orthographic camera, a 128 × 80 sphere and a shader sampling three aligned textures. Demand rendering, a capped pixel ratio and direct DOM label updates keep animation outside React state. WebGL 2 is required.
- Drag or swipe to rotate, pinch or scroll to zoom, and double-tap or double-click to center and zoom. With the globe focused use arrow keys, +, - and Home. Tap the compass for north up. Quaternion rotation avoids pole singularities. At a pole the projected north arrow disappears. Zoom is limited to 3.6×.
- Geographic coordinates are degrees north and east. Local +Y is north, +Z is (0°, 0°), and +X is (0°, 90° E). The sphere UV seam is at the antimeridian. The ray intersection is transformed back to sphere-local space before geographic conversion. All layer combinations use this geometry. Front-facing label anchors are projected with an edge margin and collision check. The Pacific uses one anchor, so its label is absent from some views of the ocean.

### Maps and licenses

[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) data is public domain. All three sources are 1:50 million. Download and extract the following files to /tmp to regenerate the committed textures with `python scripts/maps.py` using Pillow and NumPy. No Python dependencies are required to build or run the app.

- [Land polygons](https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_land.zip) — ne_50m_land.shp.
- [Natural Earth II with shaded relief and water](https://naturalearth.s3.amazonaws.com/50m_raster/NE2_50M_SR_W.zip) — NE2_50M_SR_W.tif.
- [Cross-blended hypsometric tints with shaded relief and water](https://naturalearth.s3.amazonaws.com/50m_raster/HYP_50M_SR_W.zip) — HYP_50M_SR_W.tif.

Both 10800 × 5400 rasters are resampled to 4096 × 2048 equirectangular maps. A land mask, water-color test and blurred coastal bands separate land and shallows. Land cover is recolored into greens, sand and ice. The relief map blends in elevation tints and boosts local contrast in the published hillshade. This is an illustrated representation of relief with **no geometric vertical exaggeration**. A uniform interpolates the two WebP maps in place.

A grayscale PNG provides independent cream outlines over either map. It rasterizes the land polygon rings, omits tiny rings and suppresses map frame edges. Simplified shared divides are drawn in longitude and latitude in scripts/maps.py using the seven-continent convention. Europe and Asia meet along the Urals, Ural River, Caspian Sea, Greater Caucasus, Black Sea and Turkish Straits. Africa and Asia meet at Suez, and the Americas at Panama. Open water separates other land masses. No political borders or nation-based grouping are used. Divides are educational approximations. Small islands may be simplified and the outlines widen at maximum zoom.

Nunito is bundled via Fontsource under the SIL Open Font License. The license is included in public. Interface icons use Lucide under its ISC and MIT terms.

### Verification

The Node tests cover round trips, transformed ray picking, label visibility, gesture classification and preference recovery and independence. Chromium with software WebGL was used to check initial rendering, layer combinations, mouse and emulated touch gestures, compass reset, navigation, responsive layouts, preference retention and offline reload from a subdirectory. Before release, check Safari, standalone installation, safe areas, memory use, WebGL restoration and gesture performance on physical iPhones, iPads and Android devices. No device frame-rate target has been measured.
