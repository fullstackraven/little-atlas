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

Explore → Educational overlays saves one diagram or model in the existing overlay preference. Turning off Show educational overlays clears this choice. Learn and Discover trips temporarily take priority and return to the previous reading position on exit. Models share the orthographic camera, drag/zoom controls, speech service, card styling and canvas with Inside Our Earth. Switching models retains a single snapshot of the prior Earth view. Return restores that view, including any previous guided trip. Model controls apply only for that visit. The selector is a keyboard-accessible alternative to small touch targets.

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

[IndexedDB storage](../src/craft/storage.ts) keeps up to eight worlds and one active draft in the existing `little-atlas-planetcraft` database. Each world has an independent ID. The system record holds the optional name and an ordered list of IDs, from inner to outer orbit. The first transaction upgrades the original world at its existing `saved` key and associates a legacy draft with that world if their creation timestamps match. A different creation time indicates a new world. The system record marks successful migration. A transaction failure rolls back all three changes.

Draft checkpoints snapshot the mutable heights. Edits carry the saved revision. A completed save checks identity, revision and capacity, writes the world and clears its draft atomically. Removing an ID compacts orbital order without rewriting other terrain. Clearing site data can remove the entire system.

[My solar system](../src/craft/OrbitScene.tsx) uses the educational Solar System’s Sun, paths, orbit math, controls, labels and picking. It draws a lower-detail subset of each saved mesh using the same elevation colors. Opening a world returns to the full-resolution editor. Orbital time, view and cutaway selection are transient.

## Offline behavior

### First launch

[Launch](../src/Welcome.tsx) runs before the normal app mounts. Earlier versions saved preferences automatically on mount. The presence of any v1–v3 preference record therefore serves as acknowledgement. New readers create that record by choosing **Let’s explore!**. Closing the introduction earlier leaves the choice open. The [migration check](../src/offline.ts) also recognizes previous media caches and, where database enumeration is available, the Planetcraft database. It never opens a planet transaction. Cleared, inaccessible or slow storage can make a returning reader appear new.

The welcome uses the shared narrator, viewport treatment and a lightweight globe made from the flat Earth illustration. A 16-second wait makes **Start exploring** available even if installation stalls. Preparation can continue while the app is open. Data Saver, reported cellular and 2G connections defer bulk transfers. Some browsers provide no connection type. The welcome gives an approximate data size.

### Installation and preparation

[Vite PWA](../vite.config.ts) injects a [build inventory](../scripts/inventory.mjs) into the single [Workbox worker](../scripts/sw.js). The build checks the narration registry, both unit variants, destination galleries, postcards and locator paths against production files. The worker revision incorporates this inventory. The build log counts **all** injected entries. Only the shell, local fonts, maps, illustrations, models, original galleries, geographic name clips and welcome recording are precached at install.

The active worker coordinates tabs. It compares current Workbox keys and SHA-256-addressed library keys with Cache Storage on launch, controller change, reconnect and foreground return. Four consumers share the missing queue with foreground media requests. A full response must match the expected size and digest before storage. Legacy runtime entries pass the same checks. Progress counts retained bytes, with a final key check before completion. Subsequent inventories check revision keys without decoding the library. Media reads revalidate the response and can repair a bad copy. The worker answers native MP3 probes from complete files with single-range 206 or unsatisfiable 416 responses.

The library has no routine entry limit. Unchanged keys survive shell updates. Cleanup waits for a verified inventory and a current client with no other in-scope windows. Browser quota, eviction or clearing site data can still interrupt availability. Persistence is requested on the welcome action where supported. Interrupted work survives in individual cache entries. The page retries after 15 seconds, one minute and four minutes, then waits for another lifecycle event. Mobile browsers may suspend work when locked or backgrounded. No readiness flag, planet data or preference is used to infer that a file is available. External references and original source links still need a connection.
