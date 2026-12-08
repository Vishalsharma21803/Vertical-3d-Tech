# Custom Canopy Tent — Interactive 2D/3D Product Configurator

An interactive, embeddable **2D/3D Product Configurator** built with **React, TypeScript, Three.js (`@react-three/fiber` + `@react-three/drei`), Zustand, Zod, and jsPDF**.

Supports all three canopy tent GLB models (`5' × 5'`, `6.5' × 6.5'`, and `8' × 8'`), real-time 2D ↔ 3D UV texture synchronization, Pantone/Hex color matching, dynamic API-driven pricing, Shopify cart & iframe integration, and multi-page production PDF summaries.

---

## Live Demo & Reviewer Guide

| Page | Live URL | What to Explore |
| --- | --- | --- |
| **Interactive 2D/3D Studio (Default)** | [https://vertical-3d-tech.vercel.app/](https://vertical-3d-tech.vercel.app/) | Full standalone configurator: `3D Preview \| 2D Editor` switcher, `Options`, `Uploads`, `Text`, `Background` (Pantone/Hex), resizable PiP 3D preview, live dynamic quote, JSON import/export, Production PDF, and Shopify Cart payload modal. |
| **Shopify Storefront Demo (Apex Displays)** | [https://vertical-3d-tech.vercel.app/shopify-demo](https://vertical-3d-tech.vercel.app/shopify-demo) | Full e-commerce PDP experience (also accessible via the **Storefront** button in the top bar): click any Tent Size, Frame Kit, LED Light-Up Frame, Side Walls, or Half Walls to see the live 3D gallery and dynamic price react immediately, then click **3D Preview \| Customize Your Tent** to launch the configurator inside an `<iframe>` modal and save back to cart via `postMessage`. |
| **External Website Iframe Embed** | [https://vertical-3d-tech.vercel.app/embed-demo.html](https://vertical-3d-tech.vercel.app/embed-demo.html) | Minimal third-party HTML page demonstrating embedding the configurator with a single `<iframe>` tag and inspecting live `TENT_*` `postMessage` events. |
| **Deep-Linked 3D Variant Example** | [https://vertical-3d-tech.vercel.app/?size=8x8&mode=3d&sideWalls=1_double&qty=5](https://vertical-3d-tech.vercel.app/?size=8x8&mode=3d&sideWalls=1_double&qty=5) | Opens directly on the `8' × 8'` GLB in 3D mode with a double-sided back wall and 5-unit volume discount pre-applied (all URL parameters are strictly Zod-validated). |

### Suggested 2-Minute Evaluation Walkthrough

1. **2D ↔ 3D Real-Time Sync (`/`):**
   - Open **Background**, select `Front Valance`, pick a swatch or enter a Pantone code (e.g., `185 C`), and watch both the 2D UV canvas and the top-right PiP 3D tent update instantaneously.
   - Open **Text**, click **Add New Text**, choose a font/size/color, drag/resize/rotate on the 2D canvas, and open **Uploads** to upload your own logo (or click **Insert Sample Vector Logo**).
   - Switch to **3D Preview** in the top bar to orbit freely, test camera presets (`Front`, `Back`, `Left`, `Right`, `Top`), click directly on any 3D canopy panel to select it, and switch tent sizes (`5' × 5'`, `6.5' × 6.5'`, `8' × 8'`) in **Options**.
2. **Dynamic Pricing & Production PDF (`/`):**
   - Toggle Frame Kits, Side Walls, Half Walls (note mutual exclusion when `3 Full Walls` is selected), Quantity (`3+` / `5+` / `10+` volume discounts), or `24h Rush` in **Options** to inspect the live itemized quote breakdown from `PricingService`.
   - Click **PDF** in the top bar to download a production-ready multi-page summary containing specs, pricing, 4-angle 3D snapshots, Pantone schedule, layer manifest, and flat 2D UV proof.
   - Click **Save & Cart** to inspect the generated `Design ID`, 4 captured 3D views, Shopify `/cart/add.js` payload, Shopify Draft Order line item, and copyable iframe embed snippet.
3. **Shopify Storefront & Iframe Integration (`/shopify-demo`):**
   - Click **Storefront** in the top bar (or open `/shopify-demo`).
   - Test switching Size, `Canopy Only`, `Light-Up Frame`, `1 Back Wall` (Single vs. Double-Sided), `3 Full Walls`, and `2 Half Walls` — observe the live 3D gallery and price update on every click.
   - Click **3D Preview \| Customize Your Tent** (opens the configurator in 3D inside an `<iframe>`), make an edit, and click **Save & Exit** to see the `postMessage` return flow, 4-angle preview card, PDF export, and Shopping Cart payload.

---

## Key Features

- **Unified 2D Studio + Live 3D Preview**
  - Seamless `3D | 2D` workspace switcher with a **resizable Picture-in-Picture (PiP) 3D preview** in 2D mode.
  - Independent customization of all 8 canopy zones (Front/Back/Left/Right Peaks & Valances) plus group selectors (`All Parts`, `All Valances`, `All Peaks`).
  - **Text tool:** 15 fonts, size slider (`10px–100px`), hex/picker color, Bold/Italic, layer ordering, drag/resize/rotate with 8 handles, and one-click panel snap & auto-orientation.
  - **Image/Logo uploads:** Zod-validated PNG/JPG/SVG/WebP uploads (≤ 10 MB), opacity control, aspect-ratio corner scaling, and one-click sample vector logo.
  - **Background & Pantone Matcher:** 9 studio swatches, custom color picker, and live Pantone Coated lookup (`185 C`, `286 C`, `143 C`, etc.).
  - **3D Controls:** Smooth Orbit/Front/Back/Left/Right/Top camera presets, raycast click-to-select panel on the 3D tent, optional procedural 3D Back/Side/Half walls, Light-Up LED frame visualization, and live UV Debug Grid toggle.
  - **History & Persistence:** Immutable Undo/Redo stack (`Ctrl+Z` / `Ctrl+Shift+Z`), local draft persistence, and Zod-validated JSON Export/Import.

- **Dynamic Pricing Service & Shopify Integration**
  - Pricing is decoupled from the UI in `src/services/pricingService.ts` with request-boundary Zod validation, canonicalized cache keys, volume discount tiers, dynamic customization surcharges (multi-color splits, extra text layers, uploaded logos, rush production), and accessible error/retry handling.
  - Built-in **Shopify Storefront Demo** (`/shopify-demo`) featuring a live reactive 3D product gallery (instantly reflecting size, frame, LED truss, single/double-sided walls, half walls, and saved custom artwork), mutual-exclusion variant rules, `<iframe>` studio modal opening directly in 3D mode, `window.postMessage` handshake, and `/cart/add.js` + Draft Order JSON payload inspection.
  - Light & Dark studio theme toggle powered by CSS custom properties (`src/styles/tokens.css`).
  - Standalone external host embed example at `/embed-demo.html`.

- **Production Summary PDF**
  - Generates a 2-page print-ready PDF (`production-summary-<DesignID>.pdf`) structured for Shopify order attachment, including hardware specs, itemized dynamic pricing, 4-angle 3D snapshots, Pantone color schedule, layer manifest, and flat 2D UV print proof.

---

## Architecture & Technical Decisions

```text
src/
├── types/          # Pure domain TypeScript interfaces (product, configuration, pricing, shopify, embed)
├── constants/      # Fonts, Pantone library, panel definitions, pricing tiers, validation limits
├── schemas/        # Zod schemas for URL params, forms, pricing boundary, config JSON & postMessage
├── utils/          # Pure helpers: canonicalize, safeNumber (Number.isSafeInteger), color/Pantone, UV hit-test
├── products/       # Pluggable ProductRegistry + per-model calibrated UV maps (reusable across products)
├── services/       # Swappable PricingService, Shopify payload builder, StorageService, IframeBridge
├── engine/         # Single-source-of-truth AtlasRenderer (Canvas2D -> CanvasTexture), 3D SnapshotCapture, PDFGenerator
├── store/          # Zustand store with immutable Undo/Redo history & mutual-exclusion reconciliation
├── hooks/          # usePricingQuote (canonicalized caching), useUrlSync (untrusted URL guard), useIframeSync
└── components/     # Accessible UI primitives, 2D editor, floating tool drawers, R3F 3D viewport, Shopify demo
```

### Notable Engineering Choices

1. **Product-Agnostic UV Atlas Architecture:**
   Inspecting the three provided GLBs revealed distinct UV unwraps: `Tent_5_5.glb` and `Tent 6.5_6.5.glb` use 4-way pinwheel UVs with different margins, while `Tent_8_8.glb` uses a continuous planar mitered unwrap. Rather than hard-coding UV coordinates, each variant declares calibrated `outlinePolygon` and `bleedPolygon` UV specs in `src/products/canopyTent/uvMaps.ts`. Adding another product (e.g., a 10×10 tent or table throw) only requires adding a new `ProductDefinition` entry and GLB.
2. **Deterministic Single-Engine 2D ↔ 3D Sync (No Heavy Canvas Library Bloat):**
   A single deterministic `renderCanopyAtlas()` engine drives the 2D interactive canvas, the live 3D `THREE.CanvasTexture` (`flipY = false`, preserving each GLB's baked `normalMap` and `roughnessMap`), the UV Debug grid, and the PDF print proof — avoiding external canvas framework bundle bloat while guaranteeing 1:1 visual parity.
3. **Validation & Canonicalization at Every Boundary:**
   - All URL parameters (`?size`, `?frame`, `?sideWalls`, `?halfWalls`, `?qty`, `?parent_origin`) are treated as untrusted input via `parseUntrustedUrlParams()` using `Number.isSafeInteger()` and explicit bounds.
   - `PricingService` validates and canonicalizes inputs via `canonicalizePricingRequest()` before cache lookup or execution, ensuring semantically identical requests share a single cache key.
4. **3D Asset Optimization:**
   The original GLBs (~31.9 MB total with uncompressed 2048×2048 PNGs) are preserved untouched in `assets-original/` (excluded from git), while web-optimized versions (~7.1 MB total, ~77% smaller, using resized JPEG PBR textures and unchanged geometry/UVs) are served from `public/models/` with immutable cache headers in `vercel.json`.

---

## Local Development & Verification

```bash
npm install
npm run dev        # Start Vite dev server (http://localhost:5173)
npm run typecheck  # Strict TypeScript check
npm run test       # Run Vitest suite (URL validation, canonicalization, pricing, store, Shopify payloads)
npm run build      # Production build (dist/)
```

### Routes & Embed Parameters

- `https://vertical-3d-tech.vercel.app/` — Standalone 2D/3D Configurator Studio (default entry point & iframe target)
- `https://vertical-3d-tech.vercel.app/shopify-demo` — Interactive Apex Displays Shopify Storefront PDP with live reactive 3D gallery, iframe modal & cart inspector
- `https://vertical-3d-tech.vercel.app/embed-demo.html` — Minimal external HTML page embedding the configurator via `<iframe>`
- Query parameters supported (strictly validated via Zod in `src/schemas/urlParams.schema.ts`):
  `?embed=true&size=5x5|6.5x6.5|8x8&frame=standard_frame|canopy_only|light_up_frame&sideWalls=none|1_single|1_double|3_single|3_double&halfWalls=none|set2_single|set2_double&qty=1..100&rush=true|false&mode=2d|3d&parent_origin=https://...`
