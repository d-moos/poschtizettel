# Poschtizettel

A shopping list for the phone, sorted in the order you walk through a Swiss supermarket.

- Tap an item to tick it off. Press and hold it for the amount, product photos and where to find it.
- Search forgives typos and knows Swiss and German names.
- Import a Cookidoo recipe from its link, choose the portions and untick what you have at home.
- Works offline once opened. The list stays on the device: there is no account and no server.

The app is plain HTML, CSS and JavaScript without a build step, served by GitHub Pages from the `main` branch.

## Working on it

    npx serve .                 # or any other static file server
    npm test                    # search, amounts and recipe reading
    node scripts/fotos.mjs      # refresh the product photo links

| File | What is in it |
|---|---|
| `katalog.js` | Groceries, other names for them, sections in walking order |
| `icons.js` | The drawn icons |
| `suche.js`, `mengen.js` | Search and amounts |
| `rezept.js` | Reading Cookidoo recipes |
| `fotos.js`, `fotos.json` | Product photos |
| `sw.js` | Offline use |

## Outside services

- **Product photos** come from [Open Food Facts](https://world.openfoodfacts.org) (CC BY-SA).
- **Recipes:** Cookidoo does not let other websites read its pages. The app therefore sends the recipe's link to a public page reader (`r.jina.ai`, or `api.allorigins.win` if that fails). Nothing from the list is sent.

This is a private project and has no connection to Coop, Migros, Cookidoo or Bring.
