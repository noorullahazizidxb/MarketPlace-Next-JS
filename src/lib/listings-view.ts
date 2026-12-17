/** List/Map view of /listings, kept in the URL (`?view=map`) so it survives reloads and shares. */
export type ListingsView = "list" | "map";

export const LISTINGS_VIEW_PARAM = "view";

export function parseListingsView(value: string | null | undefined): ListingsView {
  return value === "map" ? "map" : "list";
}

/** Query string for `view`, keeping every other parameter (filters, page). */
export function listingsViewQuery(current: string, view: ListingsView): string {
  const params = new URLSearchParams(current);
  if (view === "map") params.set(LISTINGS_VIEW_PARAM, "map");
  else params.delete(LISTINGS_VIEW_PARAM);
  const query = params.toString();
  return query ? `?${query}` : "";
}
