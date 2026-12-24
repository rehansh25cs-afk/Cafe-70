# Café 70° · Seawoods

React, React Router, Vite and GSAP power this single-page café website.

## Local preview

Tested with Node 24 and npm 11. Run `npm ci` and `npm run dev` in this folder, then open the local address Vite prints. Use `npm run build` and `npm run preview` for a production preview. The JSX source and compiled module scripts require an HTTP server.

- / opens the homepage. The shrinking bar shows the time left on each 5.5-second slide. Tap the caption to visit the menu. Use arrows or swipe the photo to change slides. The clock pauses during gallery viewing and in hidden tabs. Reduced motion starts paused.
- /menu?table=07 opens the menu immediately. The default is Table 07.
- /qr generates a PNG or printable sign for the website address and table number.
- /menu?dish=white and /menu?view=help open a detail or the budget picker.

## Deployment

Connect the GitHub repository to a static host, run `npm ci` and `npm run build`, and publish `dist` at the domain root. Enable the host's single-page app fallback so requests for missing files such as `/menu` and `/qr` serve `/index.html` with status 200 and preserve the requested URL. Test a direct visit to `/menu?table=07` on a phone before printing QR codes.

## Demonstration

Search for white pasta, add the skillet, and try adding garlic bread in the list. Tap the wordmark and Reset demo before starting a fresh visit. Try Help me choose with two guests and ₹300. The ₹260 pair leaves ₹40, so the ₹70 extras stay hidden until you explicitly raise or remove the budget. Manual menu choices can still exceed a budget. The budget is a recommendation preference, not a spending cap.

Selection, favourites, filters, dismissed offers and waiter acknowledgements are stored in sessionStorage per table in the current tab. A saved visit expires after two hours without a save. Reset before handing a shared device to another guest. Nothing is sent to the restaurant.

## Maintenance

- src/data/restaurant.js controls branding, photo paths, collections, pairings for groups and feature flags.
- src/data/menu.js contains 30 example dishes. Confirm menu, prices, availability, portions, ingredients, dietary labels and recipe details with the owner. Unverified spice ratings, calories and allergen lists remain unset. Verify opening hours, phone, address and permission for the supplied Zomato photos before publication.
- src/menu/engine.js contains matching, budget and pairing rules. The analytics flag defaults to false. If enabled it dispatches anonymous local browser events only. A waiter acknowledgement does not establish payment. Revenue, margin and satisfaction metrics require separately verified data.
- src/menu/visit.jsx handles session state and navigation. JSX for browsing, comparison, lists, waiter handoff and extras is in src/menu.
- src/Home.jsx and src/QR.jsx are separate lazy-loaded routes. The development server uses the React Vite plugin.

## QA

Run `node tests/motion-react.cjs` with the browser setup below to check the slideshow, native scrollbars, gallery, menu panels, list animations, keyboard input and reduced motion. Set SHOTS to 1 to save screenshots.

Run `npm test` for the data and logic suite. For the optional browser suite install playwright-core locally with `npm install --no-save --package-lock=false playwright-core`, start the dev server, then run `node tests/flows.cjs`. Set BROWSER to a Chromium-family executable if Edge is not installed in its default Windows location. Override BASE for other ports. The script checks mobile and desktop sizes, list journeys, deep links, autoplay and QR destinations. Local browser timings aren't real-world Web Vitals.

## Design references

[Popmenu full menu](https://get.popmenu.com/solutions/full-menu) and [interactive menus](https://get.popmenu.com/solutions/interactive-menus) informed the integration of photos and direct actions with the searchable catalogue. [DishPage](https://dishpage.com/) informed spelling variants. [Sunday](https://sundayapp.com/digital-menu/), [me&u](https://www.meandu.com/) and [Toast](https://pos.toasttab.com/) were reviewed for the table and staff experience. Venditas was inaccessible. Existing local Stitch exports informed the typography, pair picker and chalkboard collection. The only photographs are the five supplied [Zomato gallery](https://www.zomato.com/mumbai/cafe-70-degree-celcius-seawoods-navi-mumbai/photos) files.
