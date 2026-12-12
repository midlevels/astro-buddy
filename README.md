# Astro Buddy

A TypeScript night-sky guide. Search for a town or city and choose a result to see the sky above it at 10:00 pm on the selected local date. The date defaults to today in the selected location's time zone.

```sh
npm install
npm run dev
```

Run `npm test` for the calculation tests. `npm run build` type-checks the project and creates a production build in `dist/`.

To create a portable build ZIP that can be hosted from any URL path:

```sh
npm run build -- --base=./
(cd dist && zip -r ../astro-buddy-build.zip .)
```

The ZIP contains the static site at its root. Extract it and serve those files with any static web server; no Node.js runtime is needed to run the built site. Location search still requires an internet connection.

The `main` branch deploys to [GitHub Pages](https://midlevels.github.io/astro-buddy/) through the workflow in `.github/workflows/deploy.yml`. The default production build uses `/astro-buddy/` as its base path.

The time-lapse toggle slews the sky smoothly from 9:00 pm through midnight over 15 seconds, then returns to the normal 10:00 pm view.

The map uses an overhead azimuthal-equidistant projection: north is up, east is left, the edge is the horizon, and the center is the zenith. Stars and Solar System bodies must be above the geometric horizon and are normally shown only when their visual magnitude is strictly less than 4. The “Show stars with magnitudes < 6” toggle includes objects up to (but not including) magnitude 6 and disables time-lapse. The optional light-pollution view can impose a stricter star limit using the selected location's population as an urban sky-brightness estimate; it is not a measured sky-quality map. Bright-star distances are derived from positive parallaxes in [Hipparcos, the New Reduction](https://cdsarc.cds.unistra.fr/viz-bin/cat/I/311) (van Leeuwen, 2007); only stars brighter than magnitude 4 with positive parallax show distances. Planet and Moon brightness and topocentric positions are calculated with [Astronomy Engine](https://github.com/cosinekitty/astronomy). Stars use J2000 positions transformed to the date, without proper motion. Constellation lines can pass through stars too faint to plot. Weather, obstructions, atmospheric extinction, twilight, and light pollution can affect actual visibility.

Location search uses the [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api), which requires an internet connection. Star and constellation data are derived from [D3-Celestial](https://github.com/ofrohn/d3-celestial); its license is included in the production site as `D3-CELESTIAL-LICENSE.txt`.
