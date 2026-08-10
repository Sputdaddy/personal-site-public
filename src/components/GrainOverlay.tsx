/**
 * The tile itself: fractal noise, not the `turbulence` default. At this base
 * frequency the fractal variant reads as even film grain, while plain
 * turbulence clumps into visible blotches; `stitchTiles` keeps the repeat
 * seamless so no grid appears across a large viewport.
 *
 * 180px is the tile: small enough that one rasterisation is cheap, large
 * enough that the eye cannot find the repeat at 3.5% opacity.
 */
const GRAIN_TILE = 180

const GRAIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="${GRAIN_TILE}" height="${GRAIN_TILE}"><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#grain)"/></svg>`

/**
 * Encoded once, at module load. The URI is a constant; rebuilding it per render
 * would re-escape the same few hundred characters on every paint of every route
 * and hand the browser a new `background-image` string each time.
 */
const GRAIN_URL = `url("data:image/svg+xml,${encodeURIComponent(GRAIN_SVG)}")`

/**
 * The texture layer that stands in for imagery.
 *
 * This palette is flat by law — no gradients, no photography — so the only
 * things giving the page surface are hairlines, overlap and this grain. It sits
 * above every layer (`z-50`, fixed to the viewport) and is inert to pointers
 * and to assistive technology: it carries no information, only tooth.
 *
 * `multiply` in light theme darkens the paper into the noise; `dark:screen`
 * inverts that so the same tile lifts an ink background instead of muddying it.
 * The blend mode is the one place a `dark:` variant is needed — palette colors
 * flip themselves through the token swap on `.dark`.
 */
export function GrainOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 opacity-[0.035] mix-blend-multiply dark:mix-blend-screen"
      style={{ backgroundImage: GRAIN_URL }}
    />
  )
}
