# Family Portal

A small static site with one tab per family page, hosted on GitHub Pages.

## Add a tab

1. Put a self-contained HTML page in `pages/`, for example `pages/recipes.html`.
2. Add a line to the `TABS` list in `index.html`:

   ```js
   { id: "recipes", label: "🍲 Recipes", src: "pages/recipes.html" },
   ```

Each tab loads in its own frame, so pages keep their own styles and scripts.

## Saved data

Pages save through `js/store.js`. Right now it stores data in the browser
(localStorage), so each phone keeps its own copy. To share data between
devices, swap `FamilyStore.open()` for a hosted database such as Firebase;
the pages don't need to change.
