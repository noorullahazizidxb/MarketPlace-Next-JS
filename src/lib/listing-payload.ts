/**
 * Builds the multipart body of POST /listings and PATCH /listings/:id from
 * the create/edit form. Pure, so `tests/listing-payload.test.ts` covers it.
 */
import { toLatLng, type CoordinatePairValues, type LatLng } from "./geo/coordinates";
import { clampLocationLabel } from "./geo/location-label";

/**
 * What the body is for. An update carries the pin saved on the listing so
 * removing it can be sent as an explicit clear.
 */
export type ListingFormTarget = { kind: "create" } | { kind: "update"; savedPoint: LatLng | null };

export interface ListingFormValues extends CoordinatePairValues {
  title: string;
  description: string;
  listingType: "RENT" | "SALE";
  price: number;
  currency: string;
  location: string;
  address: string;
  categoryId: number;
}

export interface ListingImageChanges {
  newImages: readonly File[];
  /** Ids of saved images the seller removed (update only). */
  removedImageIds: readonly string[];
}

/** Sellers choose who answers buyers when an admin approves the listing. */
const DEFAULT_CONTACT_VISIBILITY = "HIDE_SELLER";

export function buildListingFormData(
  values: ListingFormValues,
  images: ListingImageChanges,
  target: ListingFormTarget,
): FormData {
  const isUpdate = target.kind === "update";
  const body = new FormData();
  body.append("title", values.title);
  body.append("description", values.description);
  body.append("listingType", values.listingType);
  body.append("price", String(values.price));
  body.append("currency", values.currency);
  body.append("location", values.location);
  const address = clampLocationLabel(values.address);
  // An empty address on update clears the saved one; on create it is just omitted.
  if (address || isUpdate) body.append("address", address);
  const point = toLatLng(values.latitude, values.longitude);
  if (point) {
    body.append("latitude", String(point.lat));
    body.append("longitude", String(point.lng));
  } else if (isUpdate && target.savedPoint) {
    // The API reads '' for both coordinates on PATCH as "clear the saved pin".
    body.append("latitude", "");
    body.append("longitude", "");
  }
  body.append("categoryId", String(values.categoryId));
  body.append("contactVisibility", DEFAULT_CONTACT_VISIBILITY);
  images.newImages.forEach((file) => body.append("images", file));
  if (isUpdate && images.removedImageIds.length > 0) {
    body.append("removeImages", JSON.stringify(images.removedImageIds));
  }
  return body;
}

