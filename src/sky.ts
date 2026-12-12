import {
  Body, Equator, EquatorFromVector, Horizon, Illumination, MakeTime, Observer,
  RotateVector, Rotation_EQJ_EQD, Vector,
} from 'astronomy-engine';
import starData from './data/stars.json';
import faintStarData from './data/stars-faint.json';
import starParallaxes from './data/star-parallaxes.json';
import starNames from './data/starnames.json';
import constellationData from './data/constellations.json';

export interface Location {
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  country?: string;
  admin1?: string;
  population?: number;
}

export interface SkyObject {
  name: string;
  type: 'star' | 'planet' | 'moon';
  magnitude: number;
  altitude: number;
  azimuth: number;
  x: number;
  y: number;
  distanceLightYears?: number;
  color?: string;
}

export interface Sky {
  objects: SkyObject[];
  lines: string[];
  constellations: Constellation[];
  sunAltitude: number;
  date: Date;
}

export interface Constellation {
  name: string;
  lines: string[];
}

const names: Record<string, string> = starNames;
const parallaxes: Record<string, number> = starParallaxes;
const planets = [Body.Mercury, Body.Venus, Body.Mars, Body.Jupiter, Body.Saturn, Body.Uranus, Body.Neptune, Body.Moon];
const allStars = [...starData.features, ...faintStarData.features];
const rad = Math.PI / 180;
const constellationNames: Record<string, string> = {
  And: 'Andromeda', Ant: 'Antlia', Aps: 'Apus', Aqr: 'Aquarius', Aql: 'Aquila',
  Ara: 'Ara', Ari: 'Aries', Aur: 'Auriga', Boo: 'Boötes', Cae: 'Caelum',
  Cam: 'Camelopardalis', Cnc: 'Cancer', CVn: 'Canes Venatici', CMa: 'Canis Major',
  CMi: 'Canis Minor', Cap: 'Capricornus', Car: 'Carina', Cas: 'Cassiopeia',
  Cen: 'Centaurus', Cep: 'Cepheus', Cet: 'Cetus', Cha: 'Chamaeleon', Cir: 'Circinus',
  Col: 'Columba', Com: 'Coma Berenices', CrA: 'Corona Australis', CrB: 'Corona Borealis',
  Crv: 'Corvus', Crt: 'Crater', Cru: 'Crux', Cyg: 'Cygnus', Del: 'Delphinus',
  Dor: 'Dorado', Dra: 'Draco', Equ: 'Equuleus', Eri: 'Eridanus', For: 'Fornax',
  Gem: 'Gemini', Gru: 'Grus', Her: 'Hercules', Hor: 'Horologium', Hya: 'Hydra',
  Hyi: 'Hydrus', Ind: 'Indus', Lac: 'Lacerta', Leo: 'Leo', LMi: 'Leo Minor',
  Lep: 'Lepus', Lib: 'Libra', Lup: 'Lupus', Lyn: 'Lynx', Lyr: 'Lyra', Men: 'Mensa',
  Mic: 'Microscopium', Mon: 'Monoceros', Mus: 'Musca', Nor: 'Norma', Oct: 'Octans',
  Oph: 'Ophiuchus', Ori: 'Orion', Pav: 'Pavo', Peg: 'Pegasus', Per: 'Perseus',
  Phe: 'Phoenix', Pic: 'Pictor', Psc: 'Pisces', PsA: 'Piscis Austrinus', Pup: 'Puppis',
  Pyx: 'Pyxis', Ret: 'Reticulum', Sge: 'Sagitta', Sgr: 'Sagittarius', Sco: 'Scorpius',
  Scl: 'Sculptor', Sct: 'Scutum', Ser: 'Serpens', Sex: 'Sextans', Tau: 'Taurus',
  Tel: 'Telescopium', Tri: 'Triangulum', TrA: 'Triangulum Australe', Tuc: 'Tucana',
  UMa: 'Ursa Major', UMi: 'Ursa Minor', Vel: 'Vela', Vir: 'Virgo', Vol: 'Volans',
  Vul: 'Vulpecula',
};

export function localDate(timezone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find(part => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function atTenPm(date: string, timezone: string): Date {
  return atLocalMinutes(date, timezone, 22 * 60);
}

export function atLocalMinutes(date: string, timezone: string, minutes: number): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Please choose a valid date.');
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 24 * 60) throw new Error('Please choose a valid local time.');
  const [year, month, day] = date.split('-').map(Number);
  const target = Date.UTC(year, month - 1, day, 0, minutes);
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  let timestamp = target;
  for (let i = 0; i < 4; i++) {
    const parts = formatter.formatToParts(new Date(timestamp));
    const get = (type: string) => Number(parts.find(part => part.type === type)?.value);
    const represented = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
    const correction = target - represented;
    if (correction === 0) return new Date(timestamp);
    timestamp += correction;
  }
  throw new Error('Could not determine 10pm in this time zone on that date.');
}

export function project(azimuth: number, altitude: number): { x: number; y: number } {
  const radius = (90 - altitude) / 90;
  return { x: -radius * Math.sin(azimuth * rad), y: -radius * Math.cos(azimuth * rad) };
}

export function lightPollutionMagnitudeLimit(location: Location): number {
  if (!location.population || location.population <= 10_000) return 4;
  const urbanity = Math.max(0, Math.min(1, (Math.log10(location.population) - 4) / 3));
  return 4 - urbanity * 1.2;
}

export function formatLightYearDistance(distance: number): string {
  return distance >= 1_000_000
    ? ` / ${(distance / 1_000_000).toFixed(1)}M LY`
    : ` / ${distance.toFixed(1)} LY`;
}

export function calculateSky(location: Location, dateString: string, accountForLightPollution = false, localMinutes = 22 * 60, showFaintObjects = false): Sky {
  const date = atLocalMinutes(dateString, location.timezone, localMinutes);
  const observer = new Observer(location.latitude, location.longitude, 0);
  const rotation = Rotation_EQJ_EQD(date);
  const time = MakeTime(date);
  const magnitudeLimit = showFaintObjects ? 6 : 4;
  const starMagnitudeLimit = accountForLightPollution
    ? Math.min(magnitudeLimit, lightPollutionMagnitudeLimit(location))
    : magnitudeLimit;
  const stars = showFaintObjects ? allStars : starData.features;

  function starPosition(raDegrees: number, decDegrees: number) {
    const ra = raDegrees * rad;
    const dec = decDegrees * rad;
    const vector = new Vector(Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec), time);
    const equatorial = EquatorFromVector(RotateVector(rotation, vector));
    return Horizon(date, observer, equatorial.ra, equatorial.dec);
  }

  const objects: SkyObject[] = [];
  for (const star of stars) {
    const [ra, dec] = star.geometry.coordinates;
    const horizontal = starPosition(ra, dec);
    if (horizontal.altitude <= 0 || star.properties.mag >= starMagnitudeLimit) continue;
    const bv = Number(star.properties.bv);
    const parallax = parallaxes[String(star.id)];
    objects.push({
      name: names[String(star.id)] || `HIP ${star.id}`,
      type: 'star', magnitude: star.properties.mag,
      altitude: horizontal.altitude, azimuth: horizontal.azimuth,
      ...project(horizontal.azimuth, horizontal.altitude),
      ...(parallax > 0 ? { distanceLightYears: 1000 / parallax * 3.26156 } : {}),
      color: bv < 0.15 ? '#cbdcff' : bv > 1.1 ? '#ffd5a1' : '#f8eed5',
    });
  }
  for (const body of planets) {
    const magnitude = Illumination(body, date).mag;
    const eq = Equator(body, date, observer, true, true);
    const horizontal = Horizon(date, observer, eq.ra, eq.dec);
    if (horizontal.altitude <= 0 || magnitude >= magnitudeLimit) continue;
    objects.push({
      name: body, type: body === Body.Moon ? 'moon' : 'planet', magnitude,
      altitude: horizontal.altitude, azimuth: horizontal.azimuth,
      ...project(horizontal.azimuth, horizontal.altitude),
    });
  }

  const lines: string[] = [];
  const constellations: Constellation[] = [];
  for (const constellation of constellationData.features) {
    const constellationLines: string[] = [];
    for (const line of constellation.geometry.coordinates) {
      for (let i = 1; i < line.length; i++) {
        const [ra1, dec1] = line[i - 1];
        const [ra2, dec2] = line[i];
        const deltaRa = ((ra2 - ra1 + 540) % 360) - 180;
        let previous: { x: number; y: number } | undefined;
        for (let step = 0; step <= 8; step++) {
          const fraction = step / 8;
          const position = starPosition(ra1 + deltaRa * fraction, dec1 + (dec2 - dec1) * fraction);
          if (position.altitude > 0) {
            const point = project(position.azimuth, position.altitude);
            if (previous) {
              const segment = `M ${previous.x} ${previous.y} L ${point.x} ${point.y}`;
              lines.push(segment);
              constellationLines.push(segment);
            }
            previous = point;
          } else {
            previous = undefined;
          }
        }
      }
    }
    if (constellationLines.length) {
      constellations.push({
        name: constellationNames[String(constellation.id)] || String(constellation.id),
        lines: constellationLines,
      });
    }
  }
  const sun = Equator(Body.Sun, date, observer, true, true);
  return { objects, lines, constellations, sunAltitude: Horizon(date, observer, sun.ra, sun.dec).altitude, date };
}
