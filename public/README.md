# Static assets

## Replacing the logo

The current `logo.svg` is a geometric placeholder in your brand style.

**To use your real logo**, export it from your design tool and save it as:

- `logo.svg` — main logo mark (used in the header/nav). Prefer a monochrome version using `fill="currentColor"` so it inherits the accent color automatically.
- `logo-wordmark.svg` (optional) — mark + "ELEVIQ" wordmark lockup, if you want to use it on the landing hero.
- `favicon.ico` or `icon.svg` — browser tab icon (place at `app/icon.svg` for Next.js to pick it up automatically).

Dimensions don't have to match — the CSS sizes it. Just make sure the SVG has a proper `viewBox` attribute.
