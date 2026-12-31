# Tempo Running

**[Open the live demo](https://sriramvs.github.io/tempo-running/)** · [Browse the catalogue](https://sriramvs.github.io/tempo-running/#all) · [View tests](test/store.test.js)

A responsive storefront for a fictional running brand. Visitors can explore nine products, compare sizes and try checkout without signing in. It uses HTML, CSS and vanilla JavaScript with no build step.

![Tempo running shoe in motion](assets/hero.jpg)

## Try it in a minute

1. Search for **silver shoes** to find the Drift Max. Pick UK 7 and add it to your bag.
2. Add the same shoe in UK 8. The bag keeps each size on a separate line.
3. Save a product with the heart button and refresh the page. Your bag and wishlist stay in this browser.
4. At checkout, switch from standard to express delivery and check the change in the total. Place a demo order and open **Demo orders** in the footer.

## Design decisions

- **Catalogue and pricing** — [store.js](store.js) keeps product data, filtering and pricing separate from the interface. Prices are integer rupees. Standard shipping is ₹99 below ₹2,999 and free from ₹2,999. Express shipping costs ₹199.
- **Bag identity** — Product ID and size identify each line. Adding the same combination increases its quantity up to ten. Invalid sizes and quantities are rejected.
- **Navigation** — [shop.js](shop.js) uses URL fragments so category and search links work on static hosting. Product details, filters and checkout use native dialogs.
- **Layout** — [style.css](style.css) uses CSS Grid, flexbox and media queries. The catalogue shares one image sheet across all product cards to reduce network requests.
- **Persistence** — The bag, wishlist and ten most recent demo orders use localStorage. If storage is unavailable the current session still works.

## Run locally

Open `index.html` directly or run the following from the repository folder and visit [localhost](http://localhost:8000/).

```sh
python -m http.server 8000
```

## Run the tests

With Node.js 20 or newer, run the built-in test runner. No packages are required.

```sh
node --test test/store.test.js
```

The tests cover catalogue consistency, search, combined filters, size handling, quantity limits and delivery totals.

## Scope

This is an educational front-end project. The checkout uses a fixed fictional address, never requests payment details and does not send orders to a server. A production store would need a backend for inventory, price verification, orders and payment processing.

Created with AI development assistance and original AI-generated product imagery. Typography uses Anton and DM Sans from Google Fonts.
