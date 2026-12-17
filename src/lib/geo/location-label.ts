/**
 * The one home for the listing's human-readable location label (`address`).
 * The API caps it at 191 characters (VARCHAR(191)) and answers 400 above
 * that. Typed text is bounded by the input's `maxLength`, but programmatic
 * values (Nominatim display names) are not, so every path clamps here.
 */
import { z } from "zod";

export const LOCATION_LABEL_MAX_LENGTH = 191;

/** Separators Nominatim joins address parts with (Latin and Arabic comma). */
const TRAILING_SEPARATORS = /[\s,،]+$/u;

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}

/**
 * Trimmed label of at most {@link LOCATION_LABEL_MAX_LENGTH} UTF-16 units.
 * A cut never splits a surrogate pair and never leaves a dangling separator.
 */
export function clampLocationLabel(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= LOCATION_LABEL_MAX_LENGTH) return trimmed;
  const end = isHighSurrogate(trimmed.charCodeAt(LOCATION_LABEL_MAX_LENGTH - 1))
    ? LOCATION_LABEL_MAX_LENGTH - 1
    : LOCATION_LABEL_MAX_LENGTH;
  return trimmed.slice(0, end).replace(TRAILING_SEPARATORS, "");
}

/** Form field: optional text that can never fail the API length check. */
export const locationLabelSchema = z
  .string()
  .optional()
  .transform((value) => clampLocationLabel(value ?? ""));
