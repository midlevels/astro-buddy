import './style.css';
import { calculateSky, formatLightYearDistance, lightPollutionMagnitudeLimit, localDate, type Location, type SkyObject } from './sky';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('App container not found.');

app.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <a class="brand" href="./" aria-label="Astro Buddy home"><span class="brand-mark" aria-hidden="true">🌛</span><span>Astro Buddy</span></a>
      <div class="top-note"><span class="live-dot"></span> A LITTLE CLOSER TO THE COSMOS</div>
    </header>
    <main>
      <section class="intro">
        <div><p class="eyebrow"><span>✦</span> YOUR PERSONAL SKY GUIDE</p>
        <h1>Look up<span class="heading-dot">.</span> <em>There's more<br class="desktop-break"> above you.</em></h1>
        <p class="intro-copy">Wherever you go, there you are!</p></div>
        <div class="intro-ornament" aria-hidden="true">✳</div>
      </section>
      <section class="workspace" aria-label="Night sky explorer">
        <aside class="sidebar">
          <div class="sidebar-heading"><span class="step-number">01 / THE DETAILS</span><span class="tiny-spark">✳</span></div>
          <h2>Make it yours<span class="heading-dot">.</span></h2>
          <p class="side-copy">A different sky for every place and every night.</p>
          <form id="search-form">
            <label for="city">YOUR LOCATION</label>
            <div class="search-wrap"><span aria-hidden="true" class="search-icon">⌕</span><input id="city" name="city" placeholder="Search town or city" autocomplete="off" required minlength="2"><button class="search-button" type="submit" aria-label="Search locations">↗</button></div>
            <div id="search-status" class="search-status" role="status" aria-live="polite"></div>
            <div id="results" class="results" aria-label="Location search results"></div>
          </form>
          <div class="current-location"><span class="pin-icon">⌖</span><div><span class="current-label">CURRENTLY EXPLORING</span><strong id="location-name"></strong><span id="coordinates"></span></div></div>
          <div class="divider"></div>
          <label for="date">PICK A NIGHT</label>
          <div class="date-wrap"><input id="date" type="date" required aria-label="Choose a date"></div>
          <div class="time-note"><span>◷</span><span>Showing the sky at <strong id="display-time">10:00 PM</strong> local time</span></div>
          <div class="divider"></div>
          <div class="view-head"><div><span class="field-label">CONSTELLATION VIEW</span><p>Connect the dots</p></div><label class="switch"><input id="constellations" type="checkbox" aria-label="Show constellation lines"><span class="slider"></span></label></div>
          <div class="view-head light-pollution-toggle"><div><span class="field-label">ACCOUNT FOR LIGHT POLLUTION</span><p>Estimate local sky brightness</p></div><label class="switch"><input id="light-pollution" type="checkbox" aria-label="Account for light pollution"><span class="slider"></span></label></div>
          <div class="view-head time-lapse-toggle"><div><span class="field-label">SHOW TIME LAPSE SLEWING (9P–12P)</span><p id="time-lapse-note">Watch the sky move</p></div><label class="switch"><input id="time-lapse" type="checkbox" aria-label="Show time lapse slewing from 9pm to midnight" aria-describedby="time-lapse-note"><span class="slider"></span></label></div>
          <div class="view-head faint-stars-toggle"><div><span class="field-label">SHOW STARS WITH MAGNITUDES &lt; 6</span><p>Reveal fainter stars and objects</p></div><label class="switch"><input id="faint-stars" type="checkbox" aria-label="Show stars with magnitudes less than 6"><span class="slider"></span></label></div>
          <div class="sidebar-bottom"><span>✧</span><p>Good things happen<br><em>when you look up.</em></p></div>
        </aside>
        <div class="chart-panel">
          <div class="chart-header"><div><p class="eyebrow chart-eyebrow"><span>✦</span> THE SKY ABOVE</p><h2 id="chart-title"></h2><p id="chart-subtitle"></p></div><div class="chart-number">YOUR WINDOW<br>TO THE UNIVERSE <span>↗</span></div></div>
          <div class="chart-area">
            <svg id="sky-chart" viewBox="0 0 640 640" role="img" aria-label="Overhead sky map. North is at the top and east is on the left."></svg>
            <div id="tooltip" class="tooltip" role="tooltip" hidden></div>
          </div>
          <div class="chart-footer"><div class="legend"><span><i class="legend-star"></i> Star</span><span><i class="legend-planet"></i> Planet</span><span><i class="legend-moon"></i> Moon</span></div><p><span>✧</span> Hover or focus on a star or constellation to discover it</p></div>
        </div>
      </section>
      <section class="below"><div><span class="below-icon">✳</span><p>MADE FOR CURIOUS MINDS <span> / </span> AND CLEAR NIGHTS</p></div><p id="sky-note">A little perspective, from right where you are.</p></section>
      <p class="method">An overhead view: the edge is the horizon, and the center is directly above you. Objects brighter than magnitude 4 are shown by default; the faint-star toggle extends the limit to magnitude 6, while the light-pollution view can impose a stricter star limit. Visibility also depends on weather and twilight. Constellation lines may connect fainter stars not shown. Star positions use J2000 catalogue coordinates without proper motion. City search by <a href="https://open-meteo.com/">Open-Meteo</a>; star and constellation data by <a href="https://github.com/ofrohn/d3-celestial">D3-Celestial</a>; calculations by <a href="https://github.com/cosinekitty/astronomy">Astronomy Engine</a>.</p>
    </main>
    <footer><span>Astro Buddy <span class="brand-dot">✳</span></span><span>A SMALL GUIDE TO A VERY BIG UNIVERSE</span><span>KEEP LOOKING UP ↑</span></footer>
  </div>`;

function get<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

const svg = get<SVGSVGElement>('#sky-chart');
const tooltip = get<HTMLDivElement>('#tooltip');
const dateInput = get<HTMLInputElement>('#date');
const search = get<HTMLInputElement>('#city');
const searchStatus = get<HTMLDivElement>('#search-status');
const results = get<HTMLDivElement>('#results');
const constellationToggle = get<HTMLInputElement>('#constellations');
const lightPollutionToggle = get<HTMLInputElement>('#light-pollution');
const timeLapseToggle = get<HTMLInputElement>('#time-lapse');
const timeLapseRow = get<HTMLDivElement>('.time-lapse-toggle');
const timeLapseNote = get<HTMLParagraphElement>('#time-lapse-note');
const faintStarsToggle = get<HTMLInputElement>('#faint-stars');
const chartArea = get<HTMLDivElement>('.chart-area');
let location: Location = { name: 'London', admin1: 'England', country: 'United Kingdom', latitude: 51.50853, longitude: -0.12574, timezone: 'Europe/London', population: 8_982_000 };
let searchController: AbortController | undefined;
let timeLapseFrame: number | undefined;
let timeLapseRun = 0;
let displayedMinutes = 22 * 60;
const timeLapseStart = 21 * 60;
const timeLapseEnd = 24 * 60;
const timeLapseDuration = 15_000;

const ns = 'http://www.w3.org/2000/svg';
function svgElement<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  return el;
}
function svgText(parent: SVGElement, text: string, attrs: Record<string, string | number>) {
  const element = svgElement('text', attrs);
  element.textContent = text;
  parent.append(element);
}
function coordinate(value: number, positive: string, negative: string) {
  return `${Math.abs(value).toFixed(2)}° ${value >= 0 ? positive : negative}`;
}
function locationLabel(place: Location) {
  return [place.name, place.admin1, place.country].filter((part, i, all) => part && all.indexOf(part) === i).join(', ');
}
function describe(object: SkyObject) {
  const magnitude = object.magnitude >= 3.995 ? '< 4' : object.magnitude.toFixed(2);
  const distance = object.type === 'star' && object.distanceLightYears !== undefined
    ? formatLightYearDistance(object.distanceLightYears)
    : '';
  return `${object.name} · magnitude ${magnitude} · ${Math.round(object.altitude)}° above horizon${distance}`;
}

function showTooltip(text: string, left: number, top: number) {
  tooltip.textContent = text;
  tooltip.hidden = false;
  tooltip.style.left = `${left}%`;
  tooltip.style.top = `${top}%`;
}

function showPointerTooltip(text: string, event: PointerEvent) {
  const bounds = chartArea.getBoundingClientRect();
  showTooltip(text,
    Math.max(0, Math.min(100, (event.clientX - bounds.left) / bounds.width * 100)),
    Math.max(0, Math.min(100, (event.clientY - bounds.top) / bounds.height * 100)));
}

function render(localMinutes = 22 * 60) {
  if (!dateInput.value) return;
  displayedMinutes = localMinutes;
  const sky = calculateSky(location, dateInput.value, lightPollutionToggle.checked, localMinutes, faintStarsToggle.checked);
  get('#location-name').textContent = locationLabel(location);
  get('#coordinates').textContent = `${coordinate(location.latitude, 'N', 'S')}  /  ${coordinate(location.longitude, 'E', 'W')}`;
  get('#chart-title').textContent = `Above ${location.name}`;
  const formattedDate = new Intl.DateTimeFormat('en', { timeZone: location.timezone, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(sky.date);
  const formattedTime = new Intl.DateTimeFormat('en', { timeZone: location.timezone, hour: 'numeric', minute: '2-digit' }).format(sky.date);
  get('#chart-subtitle').textContent = `${formattedDate}  ·  ${formattedTime}  ·  ${location.timezone.replaceAll('_', ' ')}`;
  get('#display-time').textContent = formattedTime;
  const skyNote = sky.sunAltitude > 0
    ? 'The Sun is still above the horizon at 10pm here, so stars may not be visible.'
    : sky.sunAltitude > -18
      ? 'Twilight at 10pm may make some stars harder to see.'
      : 'A little perspective, from right where you are.';
  get('#sky-note').textContent = lightPollutionToggle.checked
    ? `${skyNote} Estimated light pollution hides stars dimmer than magnitude ${lightPollutionMagnitudeLimit(location).toFixed(1)}.`
    : skyNote;

  svg.replaceChildren();
  tooltip.hidden = true;
  const defs = svgElement('defs');
  const gradient = svgElement('radialGradient', { id: 'sky-gradient', cx: '48%', cy: '38%', r: '70%' });
  gradient.append(svgElement('stop', { offset: '0%', 'stop-color': '#253b50' }), svgElement('stop', { offset: '100%', 'stop-color': '#111c2c' }));
  defs.append(gradient);
  svg.append(defs);
  const center = 320, radius = 252;
  svg.append(svgElement('circle', { cx: center, cy: center, r: radius, fill: 'url(#sky-gradient)', stroke: '#8195a3', 'stroke-opacity': '.45' }));
  for (const r of [radius / 3, radius * 2 / 3]) svg.append(svgElement('circle', { cx: center, cy: center, r, fill: 'none', stroke: '#a5b8c2', 'stroke-opacity': '.14', 'stroke-dasharray': '2 6' }));
  for (const angle of [0, 45, 90, 135]) {
    const a = angle * Math.PI / 180;
    svg.append(svgElement('line', { x1: center - radius * Math.cos(a), y1: center - radius * Math.sin(a), x2: center + radius * Math.cos(a), y2: center + radius * Math.sin(a), stroke: '#a5b8c2', 'stroke-opacity': '.10', 'stroke-dasharray': '2 7' }));
  }
  for (const [label, x, y] of [['N', 320, 45], ['E', 43, 325], ['S', 320, 602], ['W', 597, 325]] as const) {
    svgText(svg, label, { x, y, class: 'cardinal', 'text-anchor': 'middle' });
  }
  svgText(svg, 'ZENITH', { x: 329, y: 316, class: 'zenith-label' });
  svg.append(svgElement('circle', { cx: center, cy: center, r: 2, fill: '#9eb3bd', opacity: '.5' }));
  if (constellationToggle.checked) {
    for (const constellation of sky.constellations) {
      const group = svgElement('g', {
        transform: `translate(${center} ${center}) scale(${radius})`,
        fill: 'none',
        class: 'constellation-line',
        tabindex: 0,
        role: 'img',
        'aria-label': `${constellation.name} constellation`,
      });
      const title = svgElement('title');
      title.textContent = `${constellation.name} constellation`;
      const path = svgElement('path', {
        d: constellation.lines.join(' '),
        stroke: '#a6c1cd',
        'stroke-width': '.0022',
        'stroke-opacity': '.58',
      });
      const hitPath = svgElement('path', {
        d: constellation.lines.join(' '),
        stroke: '#ffffff',
        'stroke-width': '.018',
        'stroke-opacity': '0',
        'pointer-events': 'stroke',
      });
      group.append(title, path, hitPath);
      group.addEventListener('pointerenter', event => showPointerTooltip(`${constellation.name} constellation`, event));
      group.addEventListener('pointerleave', () => { tooltip.hidden = true; });
      group.addEventListener('focus', () => showTooltip(`${constellation.name} constellation`, 50, 50));
      group.addEventListener('blur', () => { tooltip.hidden = true; });
      svg.append(group);
    }
  }
  for (const object of sky.objects) {
    const x = center + object.x * radius, y = center + object.y * radius;
    const group = svgElement('g', { tabindex: 0, 'aria-label': describe(object), class: 'sky-object' });
    const title = svgElement('title');
    title.textContent = describe(object);
    group.append(title);
    const size = object.type === 'star' ? Math.max(1.3, 3.8 - object.magnitude * .6) : object.type === 'moon' ? 5 : 4;
    if (object.type !== 'star' || object.magnitude < 1) group.append(svgElement('circle', { cx: x, cy: y, r: size * 2.6, fill: object.type === 'planet' ? '#e5b977' : '#f6e8cd', opacity: '.09' }));
    group.append(svgElement('circle', { cx: x, cy: y, r: size, fill: object.color || (object.type === 'planet' ? '#e8b978' : '#f8ead0') }));
    group.append(svgElement('circle', { cx: x, cy: y, r: 9, fill: 'transparent' }));
    if (object.type !== 'star') svgText(group, object.name, { x: x + 10, y: y - 8, class: 'object-label' });
    const show = () => {
      showTooltip(describe(object), x / 640 * 100, y / 640 * 100);
    };
    group.addEventListener('pointerenter', show);
    group.addEventListener('pointerleave', () => { tooltip.hidden = true; });
    group.addEventListener('focus', show);
    group.addEventListener('blur', () => { tooltip.hidden = true; });
    svg.append(group);
  }
}

function stopTimeLapse() {
  if (timeLapseFrame !== undefined) cancelAnimationFrame(timeLapseFrame);
  timeLapseFrame = undefined;
  timeLapseRun++;
}

function startTimeLapse() {
  stopTimeLapse();
  const run = timeLapseRun;
  const startedAt = performance.now();
  render(timeLapseStart);
  const animate = (now: number) => {
    if (run !== timeLapseRun) return;
    const progress = Math.min(1, (now - startedAt) / timeLapseDuration);
    const smoothProgress = progress * progress * (3 - 2 * progress);
    render(Math.round(timeLapseStart + (timeLapseEnd - timeLapseStart) * smoothProgress));
    if (progress < 1) {
      timeLapseFrame = requestAnimationFrame(animate);
    } else {
      timeLapseFrame = undefined;
      timeLapseToggle.checked = false;
      render();
    }
  };
  timeLapseFrame = requestAnimationFrame(animate);
}

dateInput.value = localDate(location.timezone);
dateInput.addEventListener('change', () => {
  stopTimeLapse();
  timeLapseToggle.checked = false;
  try { render(); } catch (error) { searchStatus.textContent = error instanceof Error ? error.message : 'Unable to calculate the sky.'; }
});
constellationToggle.addEventListener('change', () => render(displayedMinutes));
lightPollutionToggle.addEventListener('change', () => render(displayedMinutes));
faintStarsToggle.addEventListener('change', () => {
  const showFaintStars = faintStarsToggle.checked;
  timeLapseToggle.disabled = showFaintStars;
  timeLapseRow.classList.toggle('is-disabled', showFaintStars);
  timeLapseNote.textContent = showFaintStars ? 'Unavailable while showing faint stars' : 'Watch the sky move';
  if (showFaintStars) {
    stopTimeLapse();
    timeLapseToggle.checked = false;
  }
  render();
});
timeLapseToggle.addEventListener('change', () => {
  if (timeLapseToggle.checked) startTimeLapse();
  else {
    stopTimeLapse();
    render();
  }
});
get<HTMLFormElement>('#search-form').addEventListener('submit', async event => {
  event.preventDefault();
  const query = search.value.trim();
  if (query.length < 2) { searchStatus.textContent = 'Enter at least two characters.'; return; }
  searchController?.abort();
  const controller = new AbortController();
  searchController = controller;
  results.replaceChildren();
  searchStatus.textContent = 'Searching the world…';
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name: query, count: '8', language: 'en', format: 'json' })}`, { signal: controller.signal });
    if (!response.ok) throw new Error('Location search is unavailable. Please try again.');
    const data: { results?: Location[] } = await response.json();
    const places = (data.results || []).filter(place => place.timezone && Number.isFinite(place.latitude) && Number.isFinite(place.longitude));
    if (!places.length) { searchStatus.textContent = 'No locations found. Try another search.'; return; }
    searchStatus.textContent = 'Choose a location:';
    for (const place of places) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'result';
      button.textContent = locationLabel(place);
      button.addEventListener('click', () => {
        stopTimeLapse();
        timeLapseToggle.checked = false;
        location = place;
        dateInput.value = localDate(location.timezone);
        results.replaceChildren();
        searchStatus.textContent = '';
        search.value = '';
        render();
      });
      results.append(button);
    }
  } catch (error) {
    if (controller.signal.aborted) return;
    searchStatus.textContent = error instanceof Error ? error.message : 'Location search failed. Please try again.';
  }
});
render();
