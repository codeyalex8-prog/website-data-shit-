/** Roblox helpers: inventory ownership checks + item links (public endpoints, no cookie needed) */
const TYPES = { GamePass: 'Game Pass', Asset: 'Catalog Item', Bundle: 'Bundle', Badge: 'Badge' };

const itemUrl = (type, id) => ({
  GamePass: `https://www.roblox.com/game-pass/${id}`,
  Asset: `https://www.roblox.com/catalog/${id}`,
  Bundle: `https://www.roblox.com/bundles/${id}`,
  Badge: `https://www.roblox.com/badges/${id}`,
}[type]);
const profileUrl = (id) => `https://www.roblox.com/users/${id}/profile`;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Does this Roblox user own the product?  ->  { owned: true|false } or { error: 'private' | 'rate' | 'api' }
 * product = { type: 'GamePass' | 'Asset' | 'Bundle' | 'Badge', robloxId: '123' }
 */
async function owns(robloxId, product, retry = true) {
  try {
    const r = await fetch(`https://inventory.roblox.com/v1/users/${robloxId}/items/${product.type}/${product.robloxId}/is-owned`);
    if (r.status === 403) return { error: 'private' };
    if (r.status === 429) { if (retry) { await wait(1500); return owns(robloxId, product, false); } return { error: 'rate' }; }
    if (!r.ok) return { error: 'api' };
    return { owned: (await r.text()).trim().toLowerCase() === 'true' };
  } catch { return { error: 'api' }; }
}

/** current Robux price of a product (null if unknown / not for sale) */
async function price(product) {
  try {
    let url;
    if (product.type === 'GamePass') url = `https://apis.roblox.com/game-passes/v1/game-passes/${product.robloxId}/product-info`;
    else if (product.type === 'Asset') url = `https://economy.roblox.com/v2/assets/${product.robloxId}/details`;
    else return null;
    const r = await fetch(url);
    if (!r.ok) return null;
    const d = await r.json();
    const n = d.PriceInRobux ?? d.priceInRobux ?? d.price;
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch { return null; }
}

/** refresh every product's price from Roblox. Returns true if anything changed. */
async function syncPrices(products) {
  let changed = false;
  for (const p of Object.values(products)) {
    const n = await price(p);
    if (n && n !== p.robux) { p.robux = n; changed = true; }
  }
  return changed;
}

module.exports = { TYPES, itemUrl, profileUrl, owns, price, syncPrices };
