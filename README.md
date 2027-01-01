# Family Portal

Tabs: 🎬 Movie Night, 🧸 Creche & WFH (drop-off/pick-up and who works where), 🤱 Feeding (when to breastfeed after alcohol, daily caffeine; saved only on that phone), 🗓️ Year (trips, guests, big events), 🧳 Trips (plans for each trip on the Year tab), 🎟️ Vouchers (gift cards by expiry), 💶 Money (net worth, accounts, family budget; locked to Google accounts), 🎁 Wishlists, ⚙️ Family (names used across the tabs).

A small static site with one tab per family page, hosted on GitHub Pages.

## Add a tab

1. Put a self-contained HTML page in `pages/`, for example `pages/recipes.html`.
2. Add a line to the `TABS` list in `index.html`:

   ```js
   { id: "recipes", label: "🍲 Recipes", src: "pages/recipes.html" },
   ```

Each tab loads in its own frame, so pages keep their own styles and scripts.

## Saved data

Pages save through `js/store.js`.

- With `FIREBASE_CONFIG` left as `null` in `js/firebase-config.js`, data stays in each browser.
- With a Firebase config pasted there, data goes to Firestore under `families/<family code>/`,
  shared by every phone that has opened `https://<user>.github.io/<repo>/?family=<code>` once.
  Keep the family code private: it is the key to your data.
  Family names live there too (`families/<code>/family/settings`, edited on the ⚙️ Family tab),
  so nothing personal sits in this public code. `firestore.rules` holds the
  security rules to paste into the Firebase console.

## The locked Money tab

Money data sits under `families/<code>/finance/` and needs the family code **and** a Google
sign-in on the list in `families/<code>/finance-access/members` (see `firestore.rules`).
No balances or emails live in this repo. One-time setup in the Firebase console:

1. Authentication → Sign-in method → enable **Google**.
2. Authentication → Settings → Authorized domains → add your `<user>.github.io` domain.
3. Firestore → Rules → paste `firestore.rules` and publish.

Then open the Money tab, sign in, tap "Lock it to me", and add the other person's email under 🔑 Access.

An account marked **🔒 Only me** keeps its balances and transactions under
`families/<code>/private/<sign-in id>/finance/`, which the rules open to that Google account alone.
