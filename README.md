# Arbuda Plastic

Official website for **Arbuda Plastic (KABP)** — a PVC & EVA footwear manufacturer based in Vasai East, Maharashtra, established in 2014.

**Live site:** [arbudaplastic.co.in](https://www.arbudaplastic.co.in/)

![Arbuda Plastic homepage](assets/screenshots/homepage.jpeg)

## About

Arbuda Plastic manufactures and wholesales PVC and EVA footwear under its own brand (KABP) — slippers, sandals, and school shoes — direct from its own factory. The site serves wholesale distributors, retailers, and export agents sourcing footwear in bulk across India.

## What the site does

- **Product catalog** — 49 styles across PVC and EVA footwear, with colours per style and category and size filters, organized for quick scanning by a B2B buyer, with a downloadable PDF catalogue
- **Production journey** — a photo strip of the actual factory floor (raw material → moulding → finishing → dispatch), plus a registered-facility card tying back to the GSTIN
- **Lead capture** — phone, WhatsApp (pre-filled message), and email, visible at every scroll depth
- **Trust signals** — founding year, full factory address, GSTIN, minimum order quantities, IndiaMART and Facebook presence, warranty/return policy
- **No cart, no checkout** — by design. The product is the enquiry, not a transaction

## Tech

- Vanilla HTML/CSS/JS — no framework, no bundler, no npm dependencies
- Hosted on GitHub Pages with a custom domain (`CNAME`)
- WebP images with lazy-loading below the fold and responsive `srcset`; self-hosted, preloaded woff2 fonts (no Google Fonts request)
- JSON-LD `Manufacturer` structured data on the homepage and a 45-item `Product` list on the catalogue page (no prices, enquiry only), Open Graph tags, single-H1 hierarchy
- Strict Content Security Policy (no `unsafe-eval`, fonts and scripts from `'self'` plus Cloudflare Web Analytics only), `nosniff`, strict `Referrer-Policy`, locked-down `Permissions-Policy`, set via `<meta>` since GitHub Pages cannot send custom headers
- WCAG AA — contrast-checked tokens, focus rings, ARIA landmarks, inert modal when closed, 44px minimum touch targets, reduced-motion support

## Lighthouse scores

Measured on the live site with Lighthouse mobile emulation, 2026-10-16.

| Page | Performance | Accessibility | Best Practices | SEO | LCP | CLS |
|------|-------------|---------------|----------------|-----|-----|-----|
| Home | 97 | 100 | 96 | 100 | 2.3 s | 0 |
| Products | 93 | 100 | 96 | 100 | 2.5 s | 0 |

Best Practices stays at 96 because GitHub Pages cannot send security headers (HSTS, `X-Frame-Options`).

## Design principles

Built for a wholesale buyer scanning for a supplier, not a retail shopper browsing a brand. Direct, plain-spoken copy. Credibility over decoration. Optimized for 4G Indian mobile connections — no heavy dependencies.

## Structure

```
index.html          Homepage — hero, product highlights, production journey, trust signals, contact
products.html        Full product catalog
Products/             Product card thumbnails
Products/photos/      Product modal gallery images
assets/js/            Page scripts (main.js, products.js)
assets/fonts/         Self-hosted woff2 fonts
assets/factory/       Factory production photos (About section)
arbuda-catalogue.pdf   Downloadable product catalogue
sitemap.xml, robots.txt  Search engine crawl files
CNAME                 Custom domain config for GitHub Pages
```

## Maintenance notes

Notes for whoever works on the site next (people or coding agents). Newest first.

### 2026-12-03: Home carousel fixes and product deep links

**Home product carousel (`#bandViewport` / `#bandTrack`, logic in `assets/js/main.js`, "PRODUCT MARQUEE" block)**
- Bug: the carousel did not auto-scroll on desktop or mobile. Cause: it added a sub-pixel step to `scrollLeft` each frame, and browsers round `scrollLeft` to whole pixels, so on 120Hz screens (0.45px per frame) every step was dropped. Fix: keep the position in a float (`pos`) and write it to `scrollLeft` each frame. Speed is `SPEED = 54` px per second, independent of refresh rate. Do not go back to `scrollLeft += smallNumber`.
- Bug: on touch devices one tap paused it forever, because a tap leaves a sticky `:hover`. Fix: hover-pause only for `pointerType === 'mouse'` (tracked in `mouseInside`). Do not use `:hover` or `mouseenter` to decide pausing.
- The track is the original cards plus a clone of each (102 cards for 49 products, 2 extra DP School Shoes photos) for a seamless loop. Clones are `aria-hidden` with `tabindex="-1"` links.
- Mouse drag captures the pointer only after 5px of movement, so a plain click still follows a link. Touch uses native scrolling. `prefers-reduced-motion` disables auto-scroll.

**Clicking a carousel product opens that product**
- There are no per-product pages. Products open in a modal on `products.html`.
- Each carousel card's image and name are wrapped in `<a class="card-link" href="products.html?product=<id>">`. The `<id>` must match an `id` in the `products-data` JSON in `products.html`.
- `assets/js/products.js` opens the modal for `?product=<id>` on load (unknown ids are ignored), and keeps the URL in sync while the modal opens and closes (`history.replaceState`), so product links can be shared. Works together with `?filter=`.
- The WhatsApp "Enquire" button on each card is unchanged.

**Product names:** home carousel names now match `products.html` exactly (DP-0131, DP-1101, DP-1102, Dr Hi-Fi Choice, Hi Kitty, Roma). `products.html` is the source of truth. When adding a product, add it to the `products-data` JSON first, then add a carousel card in `index.html` with the same name and a `card-link` to its id.

**Checks before shipping a carousel or product change**
- Every `card-link` id exists in `products-data`, and card names match.
- Carousel moves at simulated 120Hz and after a tap on mobile (override `requestAnimationFrame` to ~8ms in Playwright).
- Click, keyboard Enter, and touch tap open the right modal. A mouse drag does not navigate.
- Tested in Chromium only so far. Safari and iOS not yet tested.

**Deploy:** pushing to `main` triggers the GitHub Pages `build` and `deploy` checks (about 15 seconds). Verified live on 2026-12-03: the live `index.html`, `main.js` and `products.js` were byte-identical to `main`. Claude Code cloud sessions need the `arbuda-plastic` environment (it allows `www.arbudaplastic.co.in`) to fetch the live site; the Default environment blocks it.

## Status

Live and stable. Maintained on an as-needed basis.

## License

All rights reserved. See [LICENSE](LICENSE).

---

© Arbuda Plastic. All rights reserved.
