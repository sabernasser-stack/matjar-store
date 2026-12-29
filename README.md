# Matjar — store front demo

A small online store built as a portfolio sample: browse fifteen products, filter and sort them, open a product, fill a cart, check out and get an order number.

Plain HTML, CSS and JavaScript. No framework, no build step, no external requests: the fifteen product photos are local files in `img/products/`, so the whole thing runs offline.

**Live:** https://sabernasser-stack.github.io/matjar-store/

## What it does

- Product grid with live search, category filters and five sort orders, real product photography with a loading shimmer
- Product detail pages with specs and a direct add-to-cart
- Cart drawer with quantity editing, line removal, subtotal, shipping rule (free over $75) and a running total
- Checkout form with per-field validation, inline errors and a summary panel
- Order confirmation with an order number, plus an order history page
- Cart and orders persist in `localStorage`, so a reload keeps them

## Accounts

The site has a real account layer, built in the same plain HTML, CSS and JavaScript:

- **Sign in** with email and password, show/hide password, remember me, inline field errors and a clear message for wrong credentials
- **Create an account** with a name, email, password strength hint, confirmation and a terms checkbox; it signs the new user straight in
- **Forgot password** that always answers "if that address exists we sent a link", because this is a demo with no mail server
- **Account settings** to change the display name and password, and to sign out
- **A header that follows the session**: "Sign in" when signed out, the user's initials, name and a menu when signed in
- **Protected checkout and order history: a signed-out visitor who opens either is sent to sign in and then straight back to where they were**

Six accounts are seeded so the site can be opened and used straight away. Every one of them has its own history; the credentials are also listed on the sign-in page:

| Name | Email | Password |
| --- | --- | --- |
| Nour Adel | nour@matjar.app | nour1234 |
| Hana Fathy | hana@matjar.app | hana1234 |
| Omar Selim | omar@matjar.app | omar1234 |
| Yara Kamal | yara@matjar.app | yara1234 |
| Tarek Mostafa | tarek@matjar.app | tarek1234 |
| Salma Nabil | salma@matjar.app | salma1234 |

Each account keeps its own data: the store keeps each shopper's cart and orders apart, the booking app keeps each client's bookings apart, and the dashboard keeps one shared set of orders but shows them by account on its Users page.

### Honest about the security

Accounts, sessions and per-user data live in `localStorage`. Passwords are hashed with SHA-256 through the browser's SubtleCrypto and never stored in clear, but this is a front-end demo: anyone with access to the browser can read or change everything in it, and there is no server, no real reset email and no protection against someone editing the store by hand. Do not use it for real accounts.

## Techniques

- **Semantic HTML**: `header`, `nav`, `main`, `section`, `article`, `fieldset`, `legend`, `dl` for totals
- **Accessible controls**: skip link, visible focus rings, `aria-pressed` on filter chips, `aria-invalid` plus `aria-describedby` on invalid fields, a `role="status"` live region for cart changes, a focus trap and Escape-to-close on the cart dialog
- **CSS**: custom properties for the palette (with a `prefers-color-scheme` dark variant), CSS Grid for the product layout, flexbox for the header, `aspect-ratio` for media, `clamp()` typography, one breakpoint-free responsive grid using `auto-fill` and `minmax()`
- **JavaScript**: a single state object persisted to `localStorage`, hash-based routing without a router library, event delegation for cart buttons, a small validation rule table, debounce-free instant filtering with `Set`-based categories
- **Product photography**: fifteen real photos from Pexels, each downloaded once, cropped to a 4:3 frame and saved as a progressive JPEG under 120 KB, so cards line up and the page stays light. Sources and photographers are listed in `CREDITS.md`

## Files

```
index.html   markup for the catalog, product, checkout, confirmation and orders views
styles.css   layout, theme tokens, responsive rules
app.js       product data, state, rendering, routing, validation
auth.js      accounts, session, hashing, sign-in / sign-up / forgot / account pages, header menu
auth.css     the account pages and the header account menu
img/products one 4:3 photo per product, 15 files, 800 KB in total
CREDITS.md   where each photo came from and under which licence
```

## Running it

Open `index.html` directly, or serve the folder:

```
python3 -m http.server 8000
```

Then visit http://localhost:8000.

The demo accounts and their orders are seeded in the browser the first time each account is opened; clearing site data resets everything.

> Portfolio sample by **Eng Saber**. Not a real shop: no payments are taken and no orders ship.
