/** Resolve a file from Vite's `public/` directory against the document base.
 *
 * This matters for URLs placed in CSS custom properties: when a relative
 * `url()` from a custom property (e.g. `--glyph`) is substituted into a rule
 * from an external stylesheet, browsers resolve it against that stylesheet's
 * URL (`/assets/…` in production), not the document URL. Converting public
 * asset paths to absolute URLs here keeps marks, emoji and skins working in
 * both dev and built output, including sub-path deployments.
 */
export function publicUrl(path: string): string {
  return new URL(path.replace(/^\.\//, ''), document.baseURI).href
}
