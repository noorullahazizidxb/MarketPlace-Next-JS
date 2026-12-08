import { z } from "zod";
import { DEVMINDS_PRODUCTS, type DevmindsProduct } from "./devminds-products";

export const CMS_CONTENT_URL = "https://devminds.net/cms/api/public/content?version=v3";
/** Refresh CMS copy at most once an hour; the static registry covers every failure. */
export const CMS_REVALIDATE_SECONDS = 3600;
export const CMS_TIMEOUT_MS = 2500;

const cmsPayloadSchema = z.object({ liveProducts: z.array(z.unknown()) });
const cmsProductSchema = z.object({
  slug: z.string().trim().min(1),
  /** Short product name for the footer card; the CMS `title` is a long marketing headline. */
  shortTitle: z.string().trim().min(1).optional(),
  summary: z.string().trim().min(1),
});

type CmsProduct = z.infer<typeof cmsProductSchema>;

/** CMS duplicates are saved as "<slug>-copy"; they never describe a deployed app. */
function isCmsDuplicate(slug: string): boolean {
  return slug.endsWith("-copy");
}

/**
 * Refreshes registry names and descriptions from a CMS payload. Order, URLs,
 * logos and the product set always come from the registry, so unknown CMS
 * entries, "-copy" duplicates and malformed items are ignored. A payload that
 * does not match the schema returns the registry unchanged.
 */
export function mergeCmsProducts(
  registry: readonly DevmindsProduct[],
  payload: unknown,
): DevmindsProduct[] {
  const parsed = cmsPayloadSchema.safeParse(payload);
  if (!parsed.success) return [...registry];

  const bySlug = new Map<string, CmsProduct>();
  for (const item of parsed.data.liveProducts) {
    const entry = cmsProductSchema.safeParse(item);
    if (entry.success && !isCmsDuplicate(entry.data.slug)) bySlug.set(entry.data.slug, entry.data);
  }

  return registry.map((product) => {
    const cms = bySlug.get(product.cmsSlug);
    return cms ? { ...product, name: cms.shortTitle ?? product.name, description: cms.summary } : product;
  });
}

/** Server-only: registry merged with cached CMS copy; never throws. */
export async function loadDevmindsProducts(): Promise<DevmindsProduct[]> {
  try {
    const response = await fetch(CMS_CONTENT_URL, {
      next: { revalidate: CMS_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(CMS_TIMEOUT_MS),
      headers: { accept: "application/json" },
    });
    if (!response.ok) return [...DEVMINDS_PRODUCTS];
    return mergeCmsProducts(DEVMINDS_PRODUCTS, await response.json());
  } catch {
    return [...DEVMINDS_PRODUCTS];
  }
}
