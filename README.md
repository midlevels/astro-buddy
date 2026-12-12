# After Dark

A TypeScript night-sky guide. Search for a town or city and choose a result to see the sky above it at 10:00 pm on the selected local date. The date defaults to today in the selected location's time zone.

```sh
npm install
npm run dev
```

Run `npm run build` to type-check and create a production build, and `npm test` for the calculation tests.

The `main` branch deploys to [GitHub Pages](https://midlevels.github.io/after-dark/) through the workflow in `.github/workflows/deploy.yml`. The production build uses `/after-dark/` as its base path.

The time-lapse toggle slews the sky smoothly from 9:00 pm through midnight over 15 seconds, then returns to the normal 10:00 pm view.

The map uses an overhead azimuthal-equidistant projection: north is up, east is left, the edge is the horizon, and the center is the zenith. Stars and Solar System bodies must be above the geometric horizon and normally have visual magnitude strictly less than 4. The optional light-pollution view lowers the star limit using the selected location's population as an urban sky-brightness estimate; it is not a measured sky-quality map. Planet and Moon brightness and topocentric positions are calculated with [Astronomy Engine](https://github.com/cosinekitty/astronomy). Stars use J2000 positions transformed to the date, without proper motion. Constellation lines can pass through fainter stars, which are not plotted. Weather, obstructions, atmospheric extinction, twilight, and light pollution can affect actual visibility.

Location search uses the [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api), which requires an internet connection. Star and constellation data are derived from [D3-Celestial](https://github.com/ofrohn/d3-celestial); its license is included in `src/data/D3-CELESTIAL-LICENSE.txt`.
