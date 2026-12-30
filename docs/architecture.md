# Technical architecture

## Navigation and scene ownership

Learn and Discover use hash routes such as `#Learn/halves` and `#Discover/everest`. The same R3F scene stays mounted when readers change pages. The reading pages do not request a second animation loop. History entries hold their own scroll positions. The floating dock always takes readers to a section root.

Both Planetcraft entrances push the same history state in [main.tsx](../src/main.tsx). The editor loads on demand. While it is open, the underlying page is inert, Earth pauses and the workspace owns the navy viewport theme. Back restores the originating view.

## Earth renderer and interaction

React Three Fiber uses one orthographic camera, a shared mesh (default 256 × 160 sphere) and a shader sampling aligned textures. Demand rendering, a capped pixel ratio and direct DOM label updates keep animation outside React state. WebGL 2 is required.

The [style registry](../src/globe/styles.ts) selects a shader branch, optional texture and mesh shape. The shared mesh keeps its transform, camera, input and geographic anchors. Basic and Physical retain the original textures and hillshade. Water and outlines use the same geographic UVs across styles. Label anchors are projected to the active mesh and cached.

Drag or swipe to rotate, pinch or scroll to zoom, and double-tap or double-click to center and zoom. With the globe focused use arrow keys, +, - and Home. Tap the compass for north up. Quaternion rotation avoids pole singularities. At a pole the projected north arrow disappears. Magnification runs from 1× to 12×. The orthographic camera stays fixed at Z = 100,000 with near/far planes at 1 and 200,000. Only sphere scale changes for magnification. The initial pinch midpoint or wheel cursor on Earth determines an anchor. A quaternion correction holds it steady until it reaches the limb on zoom-out. Drag sensitivity follows projected radius and keyboard increments decrease with zoom.

The controls delay a single tap by 350 ms to distinguish double-taps. See [geographic picking](science-and-geography.md#geographic-picking) for the coordinate system and lookup rules.

## Lessons and discovery

Learn and Settings → Educational overlays launch temporary models. They share the orthographic camera, drag/zoom controls, speech service, card styling and canvas with Inside Our Earth. Switching models retains a single snapshot of the prior Earth view. Return restores that view, including any previous guided trip. Model controls apply only for that visit. The selector is a keyboard-accessible alternative to small touch targets.

Moving a model tucks its card away. The header chevron does the same. Use the floating information button to reopen it without changing the view, interrupting a reading or losing your place. Selecting a feature or resetting the model also brings its card back.

The exterior shader opens a 97.2° sector. Two rotating half-annuli share radial shading logic and meet a solid inner sphere. Taps trace the orthographic ray from the visible globe surface to the nearest cut face or inner sphere. A small inward tolerance helps select the crust. The legend provides a keyboard and touch alternative. React Three Fiber owns the three temporary meshes and disposes their geometry and materials on unmount.

The eight Discover categories use the same ordered [destination registry](../src/atlas/destinations.ts) as the globe. Each category cycles through a stable shuffle of its IDs at local midnight. The saved row count determines whether today’s feature sits above the carousel or spans its first two columns. Cards remember row offsets when returning from details. Filtering removes unrelated markers from rendering and picking. A marker keeps its original registry index, including in the nearby-place chooser. Choosing a place uses the existing direct marker flight and destination reading.

Discover visits and marker selections share a gallery. Leaving Explore or interrupting a camera flight cancels pending arrivals. Only the open gallery mounts images. Secondary images load lazily, and text remains available if a photograph fails. Natural destinations share a reading between detail and arrival. Human geography has a shorter arrival reading.

Discovery Mode starts each visit with all categories. The checkboxes filter categories independently and retain their selections while the card is collapsed. Cyan dots mark human geography, gold dots natural geography. The two-row Explore Our World carousel in Learn independently fills each column from top to bottom in the original lesson order.

## Preferences and local data

Preferences use [`little-atlas.v3`](../src/preferences.ts) in localStorage. Both v1 and v2 migrate terrain on to Physical Earth and off to Basic Earth. Unknown styles fall back to Basic Earth. On the first read, v1 labels true becomes Always visible and false becomes Off. Valid compass, layer, motion and rotation choices carry over. New sessions without saved preferences start with Tap to reveal, speech and compass enabled. Reduced motion follows the OS until explicitly set. A single saved educational overlay defaults to None. Temporary lessons do not write to preferences.

The same preferences store units, narration speed, Discover row count and whether to skip the Planetcraft welcome. A saved world or recoverable draft takes priority over the introduction.

## Planetcraft

The [editor](../src/craft/Planetcraft.tsx) owns a separate Three.js [scene](../src/craft/scene.ts). The [terrain](../src/craft/terrain.ts) uses six subdivisions of an octahedron with 16,386 shared vertices and 32,768 triangles. Each Float32 elevation displaces a vertex radially. A spherical water surface intersects the terrain at −0.012 relative to unit radius. Elevation drives the blend from land to mountains to white peaks.

[Gestures](../src/craft/gestures.ts) map hits into local space and interpolate brush samples along a stroke. Two fingers switch to navigation. Undo covers up to 20 completed strokes. The scene renders on demand, scheduling frames during active animation. [Idle rotation](../src/craft/rotation.ts) turns the completed exterior once every 90 seconds, pauses during interaction and waits three seconds before resuming. Reduced motion disables it.

[IndexedDB storage](../src/craft/storage.ts) keeps a draft and one saved world in `little-atlas-planetcraft`. Version 1 records pair the `octa-6` topology with heights, colors, stage, name and timestamps. The preview is optional. Construction changes and completed strokes checkpoint the draft. Explicit saving replaces the completed world and clears the draft in one transaction. Clearing site data can remove both.

## Offline behavior

The [Vite PWA configuration](../vite.config.ts) precaches the app shell, lazy scene code, local fonts, maps, models and photographs outside `public/photography/field/`. Field photographs load separately.

The 14 world names install with the app. Other recordings are cached on first playback under service worker control. Missing audio never triggers a substitute voice. The written content stays available.

Workbox caches field photographs in `little-atlas-field-photos-v1` on first view, up to 100 entries including older versions. Open the gallery and play the desired reading online before relying on them offline. A different unit setting can require another recording. Browser storage limits or eviction can affect offline availability.
