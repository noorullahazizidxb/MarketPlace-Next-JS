"use client";

import { useComponentVariants } from "@/hooks/use-component-variants";
import { ListingCard, type Listing } from "@/components/ui/organisms/listing-card";
import {
  ListingCardHorizontal,
  ListingCardEditorial,
  ListingCardMinimal,
} from "@/components/ui/organisms/listing-card-variants";
import type { ListingCardVariant } from "@/lib/theme/types";

interface ListingCardSelectorProps {
  listing: Listing;
  /** Override the variant stored in ui-context (e.g. for previews) */
  variantOverride?: ListingCardVariant;
  className?: string;
  cleanImageOverlayOnEngage?: boolean;
  priority?: boolean;
}

/** The listing-card variant from ui-context (or a parent override). */
export function useListingCardVariant(variantOverride?: ListingCardVariant): ListingCardVariant {
  const { variants } = useComponentVariants();
  return variantOverride ?? variants.listingCard ?? "grid";
}

/**
 * Selects and renders the correct listing-card variant based on the active
 * ui-context componentVariants setting, or a parent override.
 */
export function ListingCardSelector({
  listing,
  variantOverride,
  className,
  cleanImageOverlayOnEngage,
  priority,
}: Readonly<ListingCardSelectorProps>) {
  const variant = useListingCardVariant(variantOverride);

  switch (variant) {
    case "horizontal":
      return <ListingCardHorizontal listing={listing} priority={priority} className={className} />;
    case "editorial":
      return <ListingCardEditorial listing={listing} priority={priority} className={className} />;
    case "minimal":
      return <ListingCardMinimal listing={listing} className={className} />;
    default:
      return (
        <ListingCard
          listing={listing}
          className={className}
          cleanImageOverlayOnEngage={cleanImageOverlayOnEngage}
          priority={priority}
        />
      );
  }
}
