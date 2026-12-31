# Science and geography

Families can find sources under Settings → About → Educational sources. The [knowledge registry](../src/atlas/knowledge.ts), [science models](../src/atlas/science.ts) and [destination records](../src/atlas/destinations.ts) connect lessons to their references. See also [dataset credits](assets-and-credits.md).

- NASA Science **Earth Facts** for size, shape, motion and tilt. NOAA National Ocean Service fact sheets cover oceans, coordinate lines, Challenger Deep and the Date Line. National Geographic Education encyclopedia entries cover continents, maps, compass use and landforms. The seven-continent and five-ocean conventions match the geographic labels. Australia is the continent in this convention. Oceania includes a broader group of Pacific lands.
- Encyclopaedia Britannica place entries for individual oceans, poles, country profiles and destinations. Additional references include the British Antarctic Survey, US National Park Service Grand Canyon geology and UNESCO World Heritage listings for the [Great Barrier Reef](https://whc.unesco.org/en/list/154/), [Lake Baikal](https://whc.unesco.org/en/list/754/), [Mosi-oa-Tunya / Victoria Falls](https://whc.unesco.org/en/list/509/) and [Galápagos](https://whc.unesco.org/en/list/1/). These organizations retain rights in their publications. Coordinates are representative editorial choices using the local atlas and geographic references.

## Geographic picking

Geographic coordinates are degrees north and east. Local +Y is north, +Z is (0°, 0°), and +X is (0°, 90° E). The sphere UV seam is at the antimeridian. The ray intersection is transformed back to sphere-local space before geographic conversion. Style-specific meshes use the same local coordinates. Front-facing label anchors are projected with an edge margin and collision check. Always visible uses a reference anchor per feature or the most recent tap and hides anchors beyond the limb, outside the viewport or behind higher-priority labels. Tap to reveal anchors the name at the local point touched (at the axis for poles). The latest selection wins a collision. Tapping another part of the same feature hides its name. Selections exist only in memory and clear on Off or reload.

A grayscale PNG provides independent cream outlines over either map. It rasterizes the land polygon rings, omits tiny rings and suppresses map frame edges. Simplified shared divides are drawn in longitude and latitude in scripts/maps.py using the seven-continent convention. Europe and Asia meet along the Urals, Ural River, Caspian Sea, Greater Caucasus, Black Sea and Turkish Straits. Africa and Asia meet at Suez, and the Americas at Panama. Open water separates other land masses. No political borders or nation-based grouping are used. Divides are educational approximations. Small islands may be simplified and the outlines widen at maximum zoom.

`scripts/maps.py` calls `scripts/regions.py` to rasterize the Natural Earth land polygons and shared divides above at 4096 × 2048. The precached `regions.bin` contains a row index and run-length encoded feature IDs. A binary search within one row handles a tap. For this regional lookup, no runtime polygon processing or external map service is needed.

- The seven-continent convention assigns Greenland, the Caribbean and Hawaii to North America, Iceland to Europe, Madagascar to Africa and Japan and the Malay Archipelago west of New Guinea to Asia. Australia includes New Guinea, New Zealand and the wider Oceania grouping for this simplified model.
- Ocean partitions are educational approximations defined by the vertices in `scripts/regions.py`. The Southern Ocean begins at 60° S. The Arctic follows roughly 66° N with adjustments through Davis Strait and the Greenland and Norwegian seas. Atlantic and Pacific waters meet at Panama and near 67° W south of Cape Horn. The Atlantic and Indian meet at 20° E south of Africa. Indian and Pacific waters divide through Southeast Asia, Torres Strait and near 147° E south of Tasmania. The Pacific wraps across ±180°. Marginal seas are grouped with the adjacent basin. Inland waters use the surrounding land region where the land mask includes them.
- The last four degrees of latitude around each pole take precedence. Narrow straits, small islands and taps very near a coastline or divide can resolve to a neighboring region at this resolution. This is a teaching aid for 14 names, without country boundaries.

## Relief and boundaries

Both 10800 × 5400 rasters are resampled to 4096 × 2048 equirectangular maps. A land mask, water-color test and blurred coastal bands separate land and shallows. Land cover is recolored into greens, sand and ice. The relief map blends in elevation tints and boosts local contrast in the published hillshade. Physical Earth emphasizes relief through shading without changing the sphere’s radius.

- Clay uses a 384 × 192 mesh sampling a 720 × 360 height field. A smoothed land mask produces a rounded 5.5% lip, smoothed NOAA relief adds up to 4.2%, and seeded broad impressions vary the radius by up to 1.1% on both land and sea. The shader adds matte diffuse lighting and a directional coastal shadow. Sculpting marks are artistic.
- Geometric starts with 330 evenly spaced points (656 base faces). Adding samples at coasts and real ridges and retriangulating gives 1,494 surface triangles. Land rises 4.9% plus up to 7.1% for relief, tapered in the far south. Another 830 triangles close coastal walls, for 2,324 triangles. Flat normals and face samples define large planes. At regional zoom the land mask restores small islands and bays. Coarse walls can diverge from fine coastlines. Both artistic models exaggerate height and retain the 12× orthographic view.

### Countries and territories

- Countries uses the same public-domain Natural Earth Admin 0 v5.1.1 polygons and de facto conventions as the color raster. The catalog contains 246 countries and territories keyed by ADM0_A3, including dependencies and disputed entities as depicted by the source. This is not a count of recognized states. Antarctica, buffer zones, leased bases and selected disputed features such as banks and glaciers are omitted from selection. The generator lists the exclusions. English names use NAME_EN with shorter educational variants.
- The app loads the polygon stream on first use from the precached build. A tap rejects distant polygons by extent and applies an even-odd ring test including holes to each candidate. Longitudes wrap at the date line. Separate parts share a catalog entry. No nearest-country search runs over open ocean. Natural Earth land polygons can include inland lakes. Simplification (0.012 degrees), coordinate rounding and the different resolution of the painted map can affect boundary taps and very small islands.
- Automatic labels start at interior points of the largest polygon parts, then use approximate area rank, zoom, visibility and collision checks with up to 42 label elements. Revealed labels follow tap points. Countries and world regions keep independent session selections until Off or reload. Country names and cards use the shared narrator.

The crosswalk in `scripts/metadata.cjs` includes Natural Earth codes for Kosovo, South Sudan, Western Sahara, Palestine and Åland. Dependencies can have their own records. Special territories outside the source use local region and administrative-center overrides. Missing or non-applicable capitals are omitted. Some transcontinental entries list two regions. Regional groupings, flag associations and government centers imply no recognition of sovereignty. Ramallah is shown as a government center. [Nauru](https://www.britannica.com/place/Nauru) has no official capital. Yaren is a government center. The [Equatorial Guinea](https://www.britannica.com/place/Equatorial-Guinea) record reflects the January 2026 change to Ciudad de la Paz. Multiple seats are listed together for South Africa, Bolivia, Sri Lanka and Eswatini, including administrative and legislative seats. Government functions can also take place elsewhere.

## Destination coordinates

Each destination links its reading material and geographic reference in Settings. The final reference is generally the geographic article used for the marker, including the landmark used for extended features. The Colorado uses Horseshoe Bend, for example, and the Danube uses the Chain Bridge. Rivers are represented by points along their courses. The pin is independent of the photographer’s viewpoint. Point Nemo uses [NOAA’s coordinates and distance](https://oceanservice.noaa.gov/facts/nemo.html), converted from degrees and decimal minutes. Its original diagram shows equal distances schematically. The Lake Vostok photo shows the research station on the ice. The Vinson Massif, Zambezi delta, Caspian Sea and McMurdo Dry Valleys use views from space.

Extensive regions use representative locations. The Great Lakes overview is a satellite image. The first trench photo shows the southern wall of the Western Pool of Challenger Deep from Limiting Factor on July 12, 2022. The second shows the crew inside Trieste during the 1960 expedition.

## Cities of the World

[Human geography profiles](../src/atlas/human.ts) extend the [destination registry](../src/atlas/destinations.ts). Source records carry an edition or consultation year and a description of the evidence. City-specific references and individual photo licenses are on each page.

### Reproducing the ranking

Use the [UN DESA Population Division WUP 2025 F21 workbook](https://population.un.org/wup/assets/Download/Cities/WUP2025-F21-DEGURBA-Cities_Pop.xlsx) (SHA-256 `3a96030d87aec6c1c50f658d5321067d6345e1ab936c5d2854524f972caa75c0`). The Data sheet uses the Degree of Urbanisation definition. Read the **2025** midyear column in thousands. Multiply by 1,000 and retain the estimate in people. Use the Capital flag for this edition and PWCent_Latitude and PWCent_Longitude for the population-weighted marker positions. These can differ from the historic center. Display rounded millions only after ranking.

Group the 12,138 populated records by ISO3_Code using [UN M49](https://unstats.un.org/unsd/methodology/m49/overview/). Assign each urban area once using its reporting country. This puts Istanbul and all of Türkiye in Western Asia, Russia in Europe and Egypt in Africa. Treat TWN as Eastern Asia and XKX as Southern Europe for the F21 codes without separate rows in the M49 table. Within the Americas, use South America as one group and combine Northern America, Central America and the Caribbean as North America. The Oceania comparison includes Australia, New Zealand and the Pacific islands. Sort each group by unrounded population, descending. These are atlas group ranks computed from the UN estimates.

| Group (records) | First city · F21 code · estimate | Second city · F21 code · estimate |
| --- | --- | --- |
| North America (756) | Mexico City · 5439 · 17,734,212 | New York City · 8354 · 13,920,148 |
| South America (726) | São Paulo · 7303 · 18,949,790 | Buenos Aires · 4459 · 14,017,736 |
| Europe (1,185) | Moscow · 2485 · 14,524,753 | London · 5938 · 10,416,420 |
| Africa (2,435) | Cairo · 4435 · 25,566,102 | Lagos · 1265 · 12,791,699 |
| Asia (6,980) | Jakarta · 5590 · 41,913,860 | Dhaka · 6249 · 36,585,479 |
| Oceania (56) | Sydney · 2139 · 4,150,917 | Melbourne · 1634 · 3,639,893 |

[NSF McMurdo Station](https://www.nsf.gov/od/opp/ail/mcmurdo-station) on Ross Island is the Antarctic exception. Its US Antarctic Program occupancy limits are seasonal and it has no population rank. NSF gives 77° 50.89′ S and 166° 40.11′ E. These convert to approximately −77.8482°, 166.6685°.

## Inside Our Earth

Scientific references for the original lesson, illustration and explanatory model are listed in About. The [Preliminary Reference Earth Model](https://doi.org/10.1016/0031-9201(81)90046-7) (Dziewonski and Anderson, 1981), checked against [ObsPy’s PREM depth table](https://github.com/obspy/obspy/blob/master/obspy/taup/data/prem.nd), places the core boundaries at depths of 2,891 and 5,149.5 km in a sphere of radius 6,371 km. The crust uses a uniform 3.4% of the displayed radius for readability, taking space from the mantle. Real thickness varies. Colors are illustrative. Temperature estimates vary with depth, location and scientific model. See National Geographic Education on the [crust](https://education.nationalgeographic.org/resource/crust/), [mantle](https://education.nationalgeographic.org/resource/mantle/) and [core](https://education.nationalgeographic.org/resource/core/), and [NASA Earth facts](https://science.nasa.gov/earth/facts/) for core composition and magnetism. Only facts and dimensions were used. No third-party table, text or artwork was copied.

Planetcraft borrows the sequence of core, mantle and crust for creative play. Its relief, fixed water level and white peaks are artistic conventions. The model does not simulate planet formation or climate.

## Tectonic plates

The [PB2002 source and license](assets-and-credits.md#plate-data) cover the polygons and rotation poles used by the [plate generator](../scripts/plates.py).

The generator combines split polygons by code into 52 plate IDs, including separate India, Australia, Africa and Somalia plates. The 4096 × 2048 equirectangular raster uses the source’s split date line and polar closures. Each row in public/plates.bin stores runs as an exclusive little-endian uint16 end and uint8 ID. The active model decodes this into one 8 MiB byte array and uploads a nearest-filtered single-channel texture. Shader and CPU taps use the same IDs. Boundaries are approximate to about a raster cell (0.088°), with simplified treatment of wide deformation zones. They are educational and unsuitable for hazard assessment.

At one interior point per plate, subtract the Euler rotation of a neighboring plate with the most shared raster edges, then cross that relative angular velocity with the position vector. Project into local east and north to obtain direction. The speed uses a mean radius of 6,371 km. Arrows have fixed visual length. Different arrows can use different neighbors, named in the cards. These model estimates describe long-term relative motion at the sample, with no live tracking or prediction. See also [National Geographic Education on plate tectonics](https://education.nationalgeographic.org/resource/plate-tectonics/).

## Earth’s magnetic field

The [NOAA WMM2025 centered dipole](https://www.ncei.noaa.gov/products/wandering-geomagnetic-poles) guides the axis (approximately 80.85° N, 72.76° W and its antipode on our sphere). These model endpoints differ from actual wandering dip poles. Closed lines start with r = L sin² θ for magnetic colatitude θ. With solar wind on, the model compresses the sunward arcs, lengthens the opposite arcs and adds truncated polar field lines pointing down the tail. Storms, precise distances, field strength and particle paths are outside this illustration. The golden streams show diversion around the [magnetosphere](https://www.swpc.noaa.gov/phenomena/earths-magnetosphere). Some particles can enter it. Translucent curtains mark approximate [auroral regions](https://spaceplace.nasa.gov/aurora/en/). The model keeps the sample solar direction, wind and tail in one rotating frame. Reduced motion freezes the wind and curtains.

## Volcanoes

Open the lesson in How Earth works or select the model in Settings. The 9.8-second introduction turns toward the volcanic island of Fogo in Cabo Verde and opens the existing Earth cutaway. The view magnifies the crust 96× around a fixed surface point. A generic composite volcano shares this point with the cutaway, and curved beds continue beneath it during exploration. The mountain is illustrative and the terrain is not surveyed geography. Rotation stays within 37° either side of the cut and 3–26° above the horizon. Skip or reduced motion bypasses the journey.

The eight indexed surfaces in `src/globe/volcanoModel.ts` share the same coordinate frame. A wedge exposes rock layers and simplified passages. The chamber illustrates a storage region. Its colors and size, the enlarged vents and the 10-second eruption sequence are teaching aids. Eruptions vary widely. This example combines a gas and ash plume with a lava flow. A new selection or reset stops the example. Move the camera to tuck the controls away without stopping it. Pinch or scroll up to 6×, drag to turn and use two fingers or Shift-drag to pan.

The procedural geometry and original Learn illustration use no external artwork or runtime services. The British Geological Survey references in About cover volcano formation, volcano types, eruption styles and volcanic ash.

## Solar system

The [NASA Solar System](https://science.nasa.gov/solar-system/facts/) and individual NASA fact pages for [the Sun](https://science.nasa.gov/sun/facts/), [Mercury](https://science.nasa.gov/mercury/facts/), [Venus](https://science.nasa.gov/venus/facts/), [Earth](https://science.nasa.gov/earth/facts/), [the Moon](https://science.nasa.gov/moon/facts/), [Mars](https://science.nasa.gov/mars/facts/), [Jupiter](https://science.nasa.gov/jupiter/facts/), [Saturn](https://science.nasa.gov/saturn/facts/), [Uranus](https://science.nasa.gov/uranus/facts/), [Neptune](https://science.nasa.gov/neptune/facts/) and [Pluto](https://science.nasa.gov/dwarf-planets/pluto/facts/) informed the original readings. Diameters are rounded and may use mean or equatorial measurements. Original SVG illustrations and procedural materials reuse the existing Earth map.

Orbit radii, body sizes, tilt, spin and timing are illustrative. The compressed circular paths omit eccentricity and orbital inclination, including Pluto’s complex orbit. Positions do not predict the sky. The ten-second pullback pauses at the Earth–Moon pair and ends with automatic motion. Skip jumps to the overview. Focus suspends playback without changing a manual pause. Reduced motion starts at the overview paused, skips focus animations, slows explicitly requested playback and omits spin.

Drag to turn the system. Pinch or scroll over a region to magnify it up to 24×. Pan with two fingers, Shift-drag or a secondary mouse drag. Tap a visible world or its name to focus it, then zoom up to 5× within that view. Reset or Home restores the original overview. The shared orthographic camera stays outside the scene. View translation and magnification change together to keep the zoom point steady within the navigation bounds.

## Measurement units

Settings stores `units` in the existing Little Atlas preferences. New and unconfigured installations use US customary units. Use `measure` or `estimate` from `src/units.ts` for distances, areas, speeds, temperatures and plate rates in educational records. The source numbers stay metric. The shared text and read-aloud paths expand only these marked values, including range endpoints, using full unit names. Approximate source measurements can request coarser US rounding. Angles, percentages and periods keep their original units.

## Finding your way

The lesson and Explore overlay share one compass session. On a secure origin, hold the screen flat and point its top edge toward the direction of travel. Opening Finding Your Way or its Explore model requests orientation access within the tap when required. Settings → Compass Access lets you retry. The app listens for WebKit compass headings or explicitly absolute orientation samples and accounts for screen rotation. North follows the device reference. Little Atlas requests no location and applies no true-north correction.

When readings are unavailable, stale or too uncertain (reported error over 35° or invalid accuracy), the compass hides the heading. The little-atlas.v3 liveCompass preference remembers the choice to use sensors or suppress prompts after denial. Only a fresh reading is shown as live. Browser permissions and installed app access can differ. To verify on hardware, check both landscape directions and portrait against a known compass away from metal, turn through north, then background and reopen the app. Verify the globe moves independently and exiting restores the previous view.

### Our living planet

Earth’s mean diameter is about 12,742 km. The 40,075 km journey around the equator measures a circumference. On a 24-hour clock spanning 4.54 billion years, [roughly 300,000 years of Homo sapiens](https://humanorigins.si.edu/evidence/human-fossils/species/homo-sapiens) occupy about 5.7 seconds.

Earth in Motion illustrates [seasons and tilt](https://spaceplace.nasa.gov/seasons/en/). Its circular orbit maps four quarter turns to March 20, June 21, September 23 and December 21 of a representative 365-day year. Actual dates vary. The north pole keeps its direction as Earth travels, leaning toward sunlight in June. Body sizes, distance and the relative speeds of spin and revolution are simplified for visibility. The indicators describe astronomical seasons. Local weather patterns, especially in the tropics, vary.
