// The world and the plant, straight from the app: the same colours, light and drawings.
import { composeWorld, phaseTimes } from "@app/world/compose";
import { stillXml, __svgDoc, __segBody } from "@app/world/Sky";
import { ART } from "@app/world/art";
import { frostOf } from "@app/world/light";
import { mix } from "@app/world/palette";
import { sunTimes, whereFromZone } from "@app/world/sun";
import { MOOD_LINE, SCENERY_INFO, PLACE_NAMES, SEASON_NAMES } from "@app/world/places";
import { FALLBACK_DAYS } from "@app/data/fallbackDays";
import { plantLayers } from "@app/plant/Plant";
import { growthName, grewBetween, PLACE_DAYS, SEASON_DAYS } from "@app/data/growth";
export { composeWorld, phaseTimes, frostOf, mix, sunTimes, whereFromZone, MOOD_LINE, SCENERY_INFO, PLACE_NAMES, SEASON_NAMES, FALLBACK_DAYS, growthName, grewBetween, PLACE_DAYS, SEASON_DAYS };

/** A whole scene as the phone shows it. */
export const scene = (world) => stillXml(world, "vivid", 390, 844, 0, 844, 1);

/**
 * The meadow without its sky, for a wide screen: `units` of land from the far hills down. The
 * art is drawn for a phone, so the near hill (and what grows on it) is brought up to be seen.
 */
export function meadow(world, units) {
  const mine = ART.filter((s) => s.when.includes("is_peaceful"));
  const [far, treesA, treesB, hills, bank, , stones] = mine;
  const fog = ART.find((s) => /url\(#\{\{p\}\}F\)/.test(s.xml));
  const blades = ART.find((s) => s.when.includes("bladesAll"));
  const flies = ART.find((s) => s.when.includes("fliesOn"));
  const [mid, near] = __segBody(hills, world).split(/(?<=<\/g>)(?=<g><path d="M-20 600)/);
  const all = __segBody(bank, world);
  const creek = all.slice(all.indexOf('<g><path d="M249.7'));
  const flowers = all.slice(0, all.indexOf('<g><path d="M249.7'));
  const up = (d, x) => (d ? `<g transform="translate(0 ${-d})">${x}</g>` : x);
  const lift = Math.min(86, Math.max(0, 172 - 0.5 * units));
  const tiny = __segBody(blades, world) + flowers + (world.flags.fliesOn ? __segBody(flies, world) : "");
  // Grass and flowers drawn for a phone would stand waist-high on a wide screen: smaller there, and more of them.
  const k = 0.36;
  const grown = lift < 30 ? up(lift, tiny) : [0, 1, 2].map((i) => `<g transform="translate(${(i * 390 * k - 8).toFixed(1)} ${(606 - lift - 612 * k + (i % 2) * 5).toFixed(1)}) scale(${k})">${tiny}</g>`).join("");
  const body =
    [far, treesA, treesB].map((s) => __segBody(s, world)).join("") + mid + __segBody(fog, world) +
    up(lift, near + (lift < 30 ? creek + __segBody(stones, world) : "")) + grown;
  const defs = [far, treesA, treesB, hills, bank, stones, fog, blades, flies].flatMap((s) => s.defs);
  return __svgDoc(defs, body, world)
    .replace(/viewBox="[^"]*"/, `viewBox="0 404 390 ${units.toFixed(1)}"`)
    .replace(/width="390" height="844"/, `width="390" height="${units.toFixed(1)}"`);
}

const inner = (d) => (d ? d.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "") : "");
const box = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="304" viewBox="0 0 240 304">${body}</svg>`;
/** The plant in two drawings: the ground it stands in, and what the breeze moves. */
export function plant(growth, wilt = 0) {
  const L = plantLayers(growth, wilt, false, true);
  return { ground: box([L.back, L.front].map(inner).join("")), moving: box([L.seed, L.sway, L.crown].map(inner).join("")) };
}
