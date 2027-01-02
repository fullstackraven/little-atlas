# Assets, sources and credits

Keep the source records and license files with redistributed assets. Paths in the preparation notes are relative to the repository root unless absolute. See [development](development.md) for the build order and [science and geography](science-and-geography.md) for how the data are interpreted.

## Map inputs

[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) data is public domain. The three base map sources are 1:50 million. Download and extract the following files to /tmp to regenerate the committed textures with `python scripts/maps.py` using Pillow and NumPy. No Python dependencies are required to build or run the app.

- [Land polygons](https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_land.zip) — ne_50m_land.shp.
- [Natural Earth II with shaded relief and water](https://naturalearth.s3.amazonaws.com/50m_raster/NE2_50M_SR_W.zip) — NE2_50M_SR_W.tif.
- [Cross-blended hypsometric tints with shaded relief and water](https://naturalearth.s3.amazonaws.com/50m_raster/HYP_50M_SR_W.zip) — HYP_50M_SR_W.tif.

### Water

Natural Earth public-domain data requires no attribution. Download these additional 1:10 million archives and extract their contents into /tmp/hydro. The versions below refer to the VERSION files in the archives.

- [Lakes and reservoirs 5.0.0](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_lakes.zip) supplies polygons and island holes. The Aral Sea shows the split North and South remnants from the November 2021 dataset, not a current water-level estimate. Natural Earth does not specify an observation year for those records. Kati Thanda–Lake Eyre has a paler, translucent fill indicating intermittent water.
- [Rivers and lake centerlines 5.0.0](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_rivers_lake_centerlines.zip) supplies river paths. Lake centerlines and canals are excluded. River widths are exaggerated for readability and opacity varies by rank and intermittency. Rivers fade in from 1× to 4×. Small tributaries and seasonal variations are generalized.
- [Ocean 5.1.1](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_ocean.zip) provides the Caspian Sea and Lake Maracaibo shorelines, which the lake file omits. The processing windows select portions of this water mask, without drawing new shores.

### Earth styles

Run `python scripts/styles.py` with Pillow, NumPy and pyshp and these inputs in /tmp/styles. No source downloads are needed for the app build.

- Extract [Natural Earth Admin 0 Countries 1:10m v5.1.1](https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_admin_0_countries.zip). Public domain, attribution optional. Uses Natural Earth's default de facto representation, including its treatment of disputed areas. These simplified boundaries imply no position on sovereignty. Raster contacts across the date line participate in deterministic seven-color assignment. Borders are one source pixel wide. Small islands and enclaves can disappear at this scale. The same polygons provide the artistic land masks.
- Save NOAA NGDC [ETOPO5.DAT](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO5/TOPO/ETOPO5/ETOPO5.DAT) as etopo.dat. US government public-domain relief, credited here to NOAA NGDC. See the [2005 file notes](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO5/TOPO/ETOPO5/ETOPO5.txt). Rotate the Greenwich grid to start at 180° west and clamp elevations to 0–6000 m. Effective source resolution varies from five minutes to a degree. Narrow ranges and shorelines are generalized.
- Save [NASA Earth Observatory Black Marble 2016 grayscale, 3 km](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144897/BlackMarble_2016_3km_gray.jpg) as gray.jpg. Credit NASA Earth Observatory / NASA GSFC, Suomi NPP VIIRS. [Source](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) and [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) for credited educational use. No NASA endorsement. The gold rendering combines average and peak brightness with a soft halo. Lights include non-residential sources and reflect neither current conditions nor exact population.

## Country metadata and flags

The 246 political entries retain Natural Earth's names, interior points and de facto mapping policy. **World Countries 5.1.0** by Mohammed Le Doze and contributors ([source](https://github.com/mledoze/countries)) supplies region, capital and flag-code mappings. [The adapted machine-readable metadata](../src/atlas/metadata.json) is distributed under the [Open Database License 1.0](../public/metadata-license.txt). This attribution and database license apply to the adapted database. The editorial descriptions for 26 places are maintained separately. The geographic and educational data are snapshots, not a live political register.

**flag-icons 7.10.0**, © 2013 Panayiotis Lipiridis and contributors, [MIT](../public/flags-license.txt). The sprite uses normalized 4:3 designs. Some territories use a governing country's flag. No matching flag in this set was assigned to Somaliland or Northern Cyprus. No substitute flag is shown there. Flag display is illustrative and subject to local flag-use rules.

## Plate data

Contains information from [Peter Bird’s PB2002](https://doi.org/10.1029/2001GC000252) (2003), converted by Hugo Ahlenius / Nordpil with GeoJSON by csterling, available from [fraxen/tectonicplates](https://github.com/fraxen/tectonicplates/tree/339b0c56563c118307b1f4542703047f5f698fae) under the [Open Data Commons Attribution License 1.0](https://opendatacommons.org/licenses/by/1-0/). Keep this attribution and license with the derived database. About links to the source and license.

## Photography

[Photography registry](../src/atlas/photos.json) and About → Photography & Illustrations list each source file, location, title, author and applicable license. The original 50 photographs come from individual Wikimedia Commons file pages. The registry chooses one offered license for multi-licensed works. Keep these notices and links with redistributions. Each resized WebP and its display crop retain the indicated license, including ShareAlike where applicable. CC0 and public-domain images remain available on those terms. The public-domain files include Gorgo’s released Moraine Lake photograph and US government imagery from NASA, NPS, EPA and NOAA. No endorsement is implied.

The 114 field photographs include 39 for cities and McMurdo Station. The field images were auto-oriented, stripped of embedded metadata, resized within 1100 × 1550 pixels without enlargement, and encoded as WebP at quality 82. Keep credits, original file links and license notices with each adaptation. The first ten hexadecimal digits of each WebP’s SHA-256 identify its version.

## Illustrations

Original SVG compositions in `Art.tsx` and `Postcard.tsx` share scenery, shapes and colors. They are schematic illustrations rather than surveyed views. The flat map and locator globes are reduced or reprojected forms of the project's existing Natural Earth texture. Each red dot is the center of the corresponding orthographic projection. The small globes are images, not additional WebGL contexts.

The ten original planet, Sun and Moon illustrations in `public/worlds` are generated by `python scripts/worlds.py` with NumPy, SciPy and Pillow. They incorporate no third-party image pixels and require no separate image credits. The NASA fact pages linked in the science guide inform the visual cues. Vortices, cloud patterns, crater positions and colors are artistic. Lunar plains approximate major near-side features. These maps are unsuitable for surface navigation.

## Typography and icons

[Nunito](../public/Nunito-LICENSE.txt) is bundled via Fontsource under the SIL Open Font License. [Lucide](../public/Lucide-LICENSE.txt) supplies interface icons under its ISC and MIT terms.

## Narration

One locally generated US English female narrator, Kokoro Heart, reads all feature names and educational passages. See the [narration inventory, licensing and build instructions](../scripts/narration/README.md). Run `npm run narration:check` to validate the complete catalog. Settings controls narration, automatic naming and speed, and includes a narrator preview.

### Our Planet Earth

Two photographs from NASA’s Image and Video Library are distributed locally for educational use under the [NASA imagery guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). Neither source record lists a third-party rights holder. NASA does not endorse Little Atlas.

- `earth-limb.jpg` — [ISS022-E-062672](https://images.nasa.gov/details/iss022e062672), NASA / Expedition 22 crew. Space shuttle Endeavour against Earth’s atmospheric layers.
- `blue-marble.jpg` — [AS17-148-22727](https://images.nasa.gov/details/as17-148-22727), NASA / Apollo 17 crew, 1972.

The landscape galleries reuse Discover photographs with their individual authors, source links and licenses in About → Photography & Illustrations and `src/atlas/photos.json`.

Studio galleries retain the original title, credit (including adaptations), source, license and license link in photos.json. Verify rights before merging. The first entry leads the gallery and can also illustrate Earth. Studio uploads use immutable SHA-256 WebP names under photography/field, quality 82, at most 1100 × 1550 and 512 KiB. Install FFmpeg for local validation of these additions. Active and stored WebP budgets are 36 and 48 MiB respectively. Unreferenced gallery WebPs stay in Git for review but are omitted from the built offline inventory. Narration has a separate 96 MiB budget.
