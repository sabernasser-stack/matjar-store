# Matjar — store front demo

A small online store built as a portfolio sample: browse fourteen products, filter and sort them, open a product, fill a cart, check out and get an order number.

Plain HTML, CSS and JavaScript. No framework, no build step, no external requests: every image is generated inline as SVG, so the whole thing runs offline.

**Live:** https://sabernasser-stack.github.io/matjar-store/

## What it does

- Product grid with live search, category filters and five sort orders
- Product detail pages with specs and a direct add-to-cart
- Cart drawer with quantity editing, line removal, subtotal, shipping rule (free over $75) and a running total
- Checkout form with per-field validation, inline errors and a summary panel
- Order confirmation with an order number, plus an order history page
- Cart and orders persist in `localStorage`, so a reload keeps them

## Techniques

- **Semantic HTML**: `header`, `nav`, `main`, `section`, `article`, `fieldset`, `legend`, `dl` for totals
- **Accessible controls**: skip link, visible focus rings, `aria-pressed` on filter chips, `aria-invalid` plus `aria-describedby` on invalid fields, a `role="status"` live region for cart changes, a focus trap and Escape-to-close on the cart dialog
- **CSS**: custom properties for the palette (with a `prefers-color-scheme` dark variant), CSS Grid for the product layout, flexbox for the header, `aspect-ratio` for media, `clamp()` typography, one breakpoint-free responsive grid using `auto-fill` and `minmax()`
- **JavaScript**: a single state object persisted to `localStorage`, hash-based routing without a router library, event delegation for cart buttons, a small validation rule table, debounce-free instant filtering with `Set`-based categories
- **Generated artwork**: inline SVG data URIs built from each product's palette, so there are no binary assets and no network calls

## Files

```
index.html   markup for the catalog, product, checkout, confirmation and orders views
styles.css   layout, theme tokens, responsive rules
app.js       product data, state, rendering, routing, validation
```

## Running it

Open `index.html` directly, or serve the folder:

```
python3 -m http.server 8000
```

Then visit http://localhost:8000.

> Portfolio sample by **Eng Saber**. Not a real shop: no payments are taken and no orders ship.
