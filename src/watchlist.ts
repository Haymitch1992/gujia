import {
  COMPANY_BY_SECID,
  DEFAULT_COMPANIES,
  MAX_WATCHLIST,
  boardOfSecid,
  listingFromSecid,
  marketLabel,
  type AggregateMode,
  type Board,
  type Company,
} from "./companies";

const STORAGE_KEY = "ev-market-cap-watchlist-v3";
const LEGACY_KEYS = ["ev-market-cap-watchlist-v2", "ev-market-cap-watchlist-v1"];
/** 用户主动删掉的默认企业，刷新后不再自动加回 */
const DISMISSED_KEY = "ev-market-cap-dismissed-v1";

function loadDismissed(): Set<string> {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((x): x is string => typeof x === "string"));
  } catch {
    return new Set();
  }
}

function saveDismissed(ids: Set<string>): void {
  localStorage.setItem(DISMISSED_KEY, JSON.stringify([...ids]));
}

function clearDismissed(): void {
  localStorage.removeItem(DISMISSED_KEY);
}

function undismiss(id: string): void {
  const ids = loadDismissed();
  if (!ids.has(id)) return;
  ids.delete(id);
  saveDismissed(ids);
}

export interface WatchListing {
  secid: string;
  code: string;
  market: string;
  board: Board;
}

export interface WatchItem {
  id: string;
  name: string;
  listings: WatchListing[];
  primarySecid: string;
  aggregate: AggregateMode;
}

function companyToWatch(c: Company): WatchItem {
  return {
    id: c.id,
    name: c.name,
    listings: c.listings.map((l) => ({
      secid: l.secid,
      code: l.code,
      market: l.market,
      board: l.board,
    })),
    primarySecid: c.primarySecid,
    aggregate: c.aggregate,
  };
}

export function defaultWatchlist(): WatchItem[] {
  return DEFAULT_COMPANIES.map(companyToWatch);
}

function isWatchListing(v: unknown): v is WatchListing {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return typeof o.secid === "string" && typeof o.code === "string" && typeof o.market === "string";
}

function isWatchItemV3(v: unknown): v is WatchItem {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.name === "string" &&
    typeof o.primarySecid === "string" &&
    (o.aggregate === "ah" || o.aggregate === "primary" || o.aggregate === "sum") &&
    Array.isArray(o.listings) &&
    o.listings.every(isWatchListing)
  );
}

/** 兼容旧版单 secid 自选 */
function fromLegacyItem(v: unknown): WatchItem | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (typeof o.secid !== "string") return null;
  const known = COMPANY_BY_SECID.get(String(o.secid).toUpperCase());
  if (known) return companyToWatch(known);
  const listing = listingFromSecid(String(o.secid), typeof o.code === "string" ? o.code : undefined);
  return {
    id: `custom-${listing.secid.toLowerCase()}`,
    name: typeof o.name === "string" ? o.name : listing.code,
    listings: [
      {
        secid: listing.secid,
        code: listing.code,
        market: typeof o.market === "string" ? o.market : listing.market,
        board: listing.board,
      },
    ],
    primarySecid: listing.secid,
    aggregate: "primary",
  };
}

function normalizeListings(listings: WatchListing[]): WatchListing[] {
  const seen = new Set<string>();
  const out: WatchListing[] = [];
  for (const l of listings) {
    const key = l.secid.toUpperCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      secid: l.secid,
      code: l.code,
      market: l.market || marketLabel(l.secid),
      board: l.board || boardOfSecid(l.secid),
    });
  }
  return out;
}

export function loadWatchlist(): WatchItem[] {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    let fromLegacy = false;
    if (!raw) {
      for (const key of LEGACY_KEYS) {
        raw = localStorage.getItem(key);
        if (raw) {
          fromLegacy = true;
          break;
        }
      }
    }
    if (!raw) {
      const defaults = defaultWatchlist();
      saveWatchlist(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return defaultWatchlist();

    const items: WatchItem[] = [];
    for (const row of parsed) {
      if (isWatchItemV3(row)) {
        const known = DEFAULT_COMPANIES.find((c) => c.id === row.id);
        const listings = normalizeListings(
          known && known.listings.length > row.listings.length
            ? known.listings.map((l) => ({
                secid: l.secid,
                code: l.code,
                market: l.market,
                board: l.board,
              }))
            : row.listings,
        );
        items.push({
          ...row,
          listings,
          aggregate: known?.aggregate ?? row.aggregate,
          primarySecid: known?.primarySecid ?? row.primarySecid,
        });
      } else {
        const legacy = fromLegacyItem(row);
        if (legacy) items.push(legacy);
      }
      if (items.length >= MAX_WATCHLIST) break;
    }

    if (items.length === 0) return defaultWatchlist();

    // 不再把已删除的默认企业自动加回；仅保存规范化后的名单
    saveWatchlist(items);
    if (fromLegacy) {
      for (const key of LEGACY_KEYS) localStorage.removeItem(key);
    }
    return items;
  } catch {
    return defaultWatchlist();
  }
}

export function saveWatchlist(items: WatchItem[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_WATCHLIST)));
}

function hasSecid(item: WatchItem, secid: string): boolean {
  return item.listings.some((l) => l.secid.toUpperCase() === secid.toUpperCase());
}

export function addListingToWatchlist(
  list: WatchItem[],
  hit: { secid: string; code: string; name: string; market: string },
): WatchItem[] {
  const secidKey = hit.secid.toUpperCase();
  if (list.some((item) => hasSecid(item, hit.secid))) {
    return list;
  }

  const known = COMPANY_BY_SECID.get(secidKey);
  if (known) {
    const existingIdx = list.findIndex((item) => item.id === known.id);
    if (existingIdx >= 0) {
      const existing = list[existingIdx];
      const nextListings = normalizeListings([
        ...existing.listings,
        ...known.listings.filter((l) => l.secid.toUpperCase() === secidKey),
      ]);
      // 若用户补齐了 A+H，升级为累计
      const boards = new Set(nextListings.map((l) => l.board));
      const aggregate: AggregateMode =
        known.aggregate === "ah" || (boards.has("A") && boards.has("H"))
          ? "ah"
          : known.aggregate === "primary" || (boards.has("US") && (boards.has("HK") || boards.has("H")))
            ? "primary"
            : existing.aggregate;
      const next = [...list];
      next[existingIdx] = {
        ...existing,
        listings: nextListings,
        aggregate,
        primarySecid: existing.primarySecid || known.primarySecid,
      };
      saveWatchlist(next);
      return next;
    }
    if (list.length >= MAX_WATCHLIST) return list;
    const created = companyToWatch(known);
    undismiss(known.id);
    // 只先加入用户点选的那一地，其余同组上市地一并带上以便累计
    const next = [...list, created];
    saveWatchlist(next);
    return next;
  }

  // 若已有卡片可按名称近似合并？过于危险，跳过。只新建。
  if (list.length >= MAX_WATCHLIST) return list;
  const listing = listingFromSecid(hit.secid, hit.code);
  const created: WatchItem = {
    id: `custom-${hit.secid.toLowerCase()}`,
    name: hit.name,
    listings: [
      {
        secid: listing.secid,
        code: listing.code,
        market: hit.market || listing.market,
        board: listing.board,
      },
    ],
    primarySecid: listing.secid,
    aggregate: "primary",
  };
  const next = [...list, created];
  saveWatchlist(next);
  return next;
}

export function removeFromWatchlist(list: WatchItem[], id: string): WatchItem[] {
  const next = list.filter((item) => item.id !== id);
  const dismissed = loadDismissed();
  dismissed.add(id);
  saveDismissed(dismissed);
  saveWatchlist(next);
  return next;
}

export function resetWatchlist(): WatchItem[] {
  clearDismissed();
  const defaults = defaultWatchlist();
  saveWatchlist(defaults);
  return defaults;
}

export function allSecids(list: WatchItem[]): string[] {
  return list.flatMap((item) => item.listings.map((l) => l.secid));
}
