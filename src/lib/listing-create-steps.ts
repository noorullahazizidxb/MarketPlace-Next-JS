import type { TranslationKey } from "@/lib/i18n";

/** Title keys of the create-listing wizard, one per step in order; typed so every key must exist in the English messages. */
export const LISTING_CREATE_STEP_TITLE_KEYS = [
  "listingsCreateStep1Title",
  "listingsCreateStep2Title",
  "listingsCreateStep3Title",
  "listingsCreateStep4Title",
] as const satisfies readonly TranslationKey[];
