/**
 * Zusammenspiel mit Darshyne's Automation Suite (DAS).
 *
 * Ist DAS · Loot & Trade mit "Wurfwaffen" aktiv, übernimmt DAS den Wurf selbst: Animation, Steckenbleiben
 * (Kopie im Inventar des Ziels) und Liegenbleiben als DAS-Haufen. Dieses Modul ergänzt dann nur:
 *  - steckende Waffen markieren → Symbol am Token, Herausziehen per Doppelklick (als Angriff), Hervorhebung
 *  - die geworfene Waffe beim Werfer löschen, sobald die Anzahl 0 ist (erst NACHDEM DAS seine Kopie angelegt hat)
 *  - gebundene Waffen (Warbond, Pakt der Klinge …): die Bindung wandert auf die DAS-Kopie, damit das Zurückrufen sie findet
 *  - Waffenset im Ascandir Combat HUD + Ausrüsten, wenn die Waffe zurückkommt (auch beim Aufheben aus einem DAS-Haufen)
 */
import { MODULE_ID, setting, boundOf, restoreHudSlots, randomBetween } from "./config.mjs";
import { gmHandlers } from "./net.mjs";

export const DAS_CORE = "dnd5e-combat";
export const DAS_LOOT = "darsh-loot";
const RESOLUTION_HOOK = `${DAS_CORE}.resolution`;
const FINAL_STEPS = new Set(["done", "missed"]);

/** Does DAS handle thrown weapons in this world? */
export function dasHandlesThrows() {
  let mode = "auto";
  try { mode = setting("dasMode") ?? "auto"; } catch {}
  if ( mode === "off" ) return false;
  if ( !game.modules.get(DAS_LOOT)?.active ) return false;
  try { return game.settings.get(DAS_LOOT, "thrownWeapons") !== false; } catch { return true; }
}

/** Does DAS · Core run the combat loop (it resolves every attack itself: hit, damage, applying)? */
export function dasCoreRuns() {
  let mode = "auto";
  try { mode = setting("dasMode") ?? "auto"; } catch {}
  return (mode !== "off") && !!game.modules.get(DAS_CORE)?.active;
}

const isActiveGM = () => game.users.activeGM?.isSelf === true;

/** The DAS pile (region on a scene) a store actor belongs to, with its center: { region, scene, center } or null. */
export function dasPileOf(store) {
  let uuid = null;
  try { uuid = store?.getFlag?.(DAS_LOOT, "containerOf"); } catch { uuid = null; }
  if ( !uuid ) return null;
  const behavior = fromUuidSync(uuid, { strict: false });
  const region = behavior?.parent;
  const pile = region?.getFlag?.(DAS_LOOT, "pile");
  if ( !pile ) return null;
  const scene = region.parent;
  const tile = pile.tile ? scene?.tiles.get(pile.tile) : null;
  const center = tile ? { x: tile.x + (tile.width / 2), y: tile.y + (tile.height / 2) } : null;
  return { region, scene, center, pile };
}

/**
 * After something was taken out of a DAS pile (active GM): an emptied pile goes away (region + tile, like DAS's own
 * clearIfEmpty); otherwise its picture follows what is left. An encounter chest stays as it is.
 */
export async function clearDasPile(store) {
  const info = dasPileOf(store);
  if ( !info || info.pile.encounter ) return;
  const coins = Object.values(store.system?.currency ?? {}).some(v => Number(v) > 0);
  if ( store.items.size || coins ) {
    const tile = info.pile.tile ? info.scene.tiles.get(info.pile.tile) : null;
    if ( tile && (store.items.size === 1) ) {
      const img = store.items.contents[0].img;
      if ( img && (tile.texture.src !== img) ) await tile.update({ "texture.src": img });
    }
    return;
  }
  await info.region.delete({ dloTrapAsk: false });
}

/** A DAS pile (its store actor), not a creature. */
export function isPileStore(actor) {
  try { return !!actor?.getFlag?.(DAS_LOOT, "containerOf"); } catch { return false; }
}

/* -------------------------------------------- */
/*  Pending throws (active GM)                   */
/* -------------------------------------------- */

/** key `${throwerUuid}|${itemId}` → pending throw */
const pending = new Map();

gmHandlers.dasThrow = async (data) => {
  const thrower = await fromUuid(data.actorUuid);
  if ( !thrower ) return { ok: false };
  const key = `${thrower.uuid}|${data.itemId}`;
  const p = {
    key, thrower, itemId: data.itemId, name: data.name, img: data.img,
    quantityBefore: data.quantity ?? 1, bound: data.bound ?? null, returnAtOnce: !!data.returnAtOnce,
    copied: false, done: false
  };
  pending.set(key, p);
  // Fallback: DAS waits for the damage roll before it lands the weapon; give it plenty of time
  p.timer = setTimeout(() => finalize(p), 180000);
  return { ok: true };
};

/** The throw is over: take the weapon away from the thrower (one piece), delete the line at 0. */
async function finalize(p) {
  if ( p.done ) return;
  p.done = true;
  clearTimeout(p.timer);
  pending.delete(p.key);
  if ( p.returnAtOnce ) return;
  const live = p.thrower.items.get(p.itemId);
  if ( !live ) return;
  let qty = live.system.quantity ?? 0;
  // DAS copied a weapon although dnd5e did not take one (attack out of reach rolled as melee): take it now
  if ( p.copied && (qty >= p.quantityBefore) ) {
    qty = Math.max(0, p.quantityBefore - 1);
    await live.update({ "system.quantity": qty });
  }
  if ( (qty <= 0) && setting("removeEmpty") ) {
    const { storeItemSnapshot } = await import("./actions.mjs");
    await storeItemSnapshot(live);
    await live.delete();
  }
}

/** DAS has put a copy of the thrown weapon somewhere (in the target, or in a pile). */
async function onCopyCreated(item, p) {
  p.copied = true;
  const actor = item.parent;
  if ( p.returnAtOnce ) {
    // Bound weapon set to "return at once": nothing stays behind
    await item.delete();
    return finalize(p);
  }
  if ( p.bound ) {
    await item.setFlag(MODULE_ID, "bound", { key: p.bound.key, ownerUuid: p.bound.ownerUuid, via: p.bound.via ?? null });
  }
  if ( !isPileStore(actor) ) {
    // Lodged in a creature: mark it on its token → symbol, pull-out, highlight
    const doc = actor.isToken ? actor.token : actor.getActiveTokens?.(false, true)?.[0];
    if ( doc ) {
      await doc.setFlag(MODULE_ID, `stuck.${item.id}`, {
        angle: randomBetween(0, Math.PI * 2), img: item.img, name: item.name, bound: p.bound ?? null, via: "das"
      });
    }
  }
  // Give DAS a moment to finish the pile, then take the weapon from the thrower
  setTimeout(() => finalize(p), 800);
}

function onCreateItem(item) {
  if ( !isActiveGM() || (item.type !== "weapon") || !(item.parent instanceof Actor) ) return;
  for ( const p of pending.values() ) {
    if ( p.done || (item.name !== p.name) ) continue;
    if ( (item.parent === p.thrower) || (item.parent.uuid === p.thrower.uuid) ) continue;
    onCopyCreated(item, p).catch(err => console.error(`${MODULE_ID} | DAS copy`, err));
    return;
  }
}

/** DAS finished an attack: if it left nothing behind (no copy), close the throw after a moment. */
function onResolution(resolution) {
  if ( !isActiveGM() || !FINAL_STEPS.has(resolution?.step) ) return;
  const source = resolution.source ?? "";
  for ( const p of pending.values() ) {
    if ( p.done || (p.thrower.uuid !== source) ) continue;
    setTimeout(() => finalize(p), 2500);
  }
}

/* -------------------------------------------- */
/*  Back to the owner: weapon set + equip        */
/* -------------------------------------------- */

/** Thrower side: remember the weapon set slot (and equipped) of the thrown weapon, by name. */
export async function rememberThrown(actor, item, hudSlots) {
  if ( !hudSlots || !actor?.isOwner ) return;
  await actor.setFlag(MODULE_ID, `thrownAway.${item.id}`, { name: item.name, img: item.img, hud: hudSlots, at: Date.now() });
}

function recordFor(actor, item) {
  const records = actor.getFlag(MODULE_ID, "thrownAway") ?? {};
  for ( const [id, r] of Object.entries(records) ) {
    if ( r?.name === item.name ) return [id, r];
  }
  return null;
}

async function restoreFromRecord(item) {
  const actor = item.parent;
  if ( !(actor instanceof Actor) || (item.type !== "weapon") ) return;
  const found = recordFor(actor, item);
  if ( !found ) return;
  const [id, rec] = found;
  // The thrown line itself changing (dnd5e takes one when it's thrown): not a return
  if ( id === item.id ) return;
  // The original line is still there (more than one left) → nothing to restore
  if ( (id !== item.id) && actor.items.has(id) && (actor.items.get(id).name === item.name) ) {
    return actor.unsetFlag(MODULE_ID, `thrownAway.${id}`);
  }
  await actor.unsetFlag(MODULE_ID, `thrownAway.${id}`);
  await restoreHudSlots(actor, { flags: { [MODULE_ID]: { hud: rec.hud } } }, item);
}

/** A bound weapon back with its owner by any way (e.g. picked up from a DAS pile): no longer "away". */
async function clearAway(item) {
  const actor = item.parent;
  const b = boundOf(item);
  if ( !(actor instanceof Actor) || !b?.key || (b.ownerUuid && (b.ownerUuid !== actor.uuid)) ) return;
  if ( actor.getFlag(MODULE_ID, `boundAway.${b.key}`) ) await actor.unsetFlag(MODULE_ID, `boundAway.${b.key}`);
}

export function registerDas() {
  Hooks.on("createItem", item => {
    onCreateItem(item);
    if ( !isActiveGM() ) return;
    restoreFromRecord(item).catch(err => console.warn(`${MODULE_ID} | weapon set`, err));
    clearAway(item).catch(err => console.warn(`${MODULE_ID} | bond`, err));
  });
  Hooks.on("updateItem", (item, changes) => {
    if ( !isActiveGM() || (foundry.utils.getProperty(changes, "system.quantity") === undefined) ) return;
    restoreFromRecord(item).catch(err => console.warn(`${MODULE_ID} | weapon set`, err));
  });
  Hooks.on(RESOLUTION_HOOK, resolution => {
    try { onResolution(resolution); } catch(err) { console.warn(`${MODULE_ID} | DAS resolution`, err); }
  });
}

export { boundOf };
