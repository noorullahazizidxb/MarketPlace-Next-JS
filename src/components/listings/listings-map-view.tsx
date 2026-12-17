"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { List, MapPinOff } from "lucide-react";
import { Button } from "@/components/ui/molecules/button";
import { Reveal } from "@/components/ui/atoms/reveal";
import { MapSkeleton } from "@/components/map/map-frame";
import { useLanguage } from "@/components/providers/language-provider";
import type { Listing } from "@/components/ui/organisms/listing-card";
import { formatMessage } from "@/lib/i18n";
import { mappableListings } from "@/lib/listing-card-model";

const ListingsMap = dynamic(() => import("@/components/listings/listings-map"), {
  ssr: false,
  loading: () => <BrowseMapSkeleton />,
});

function BrowseMapSkeleton() {
  const { t } = useLanguage();
  return <MapSkeleton height="browse" label={t("loading")} />;
}

/**
 * Map view of the loaded (filtered) listings. Listings without a pin are
 * counted, not hidden silently; with no pins at all it offers the list.
 */
export function ListingsMapView({
  listings,
  loading,
  onShowList,
}: Readonly<{ listings: readonly Listing[]; loading: boolean; onShowList: () => void }>) {
  const { t } = useLanguage();
  const items = useMemo(() => mappableListings(listings), [listings]);

  if (loading) return <BrowseMapSkeleton />;

  if (items.length === 0) {
    return (
      <Reveal className="grid min-h-72 place-items-center rounded-[1.35rem] border border-dashed border-border bg-muted/15 p-6 text-center">
        <div>
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            <MapPinOff className="size-5" aria-hidden />
          </span>
          <h3 className="mt-4 app-text-heading-sm font-semibold">{t("listingsMapEmptyTitle")}</h3>
          <p className="mx-auto mt-2 max-w-md app-text-body text-muted-foreground">{t("listingsMapEmptyBody")}</p>
          <Button variant="secondary" size="sm" LeftIcon={List} className="mt-4" onClick={onShowList}>
            {t("listingsShowList")}
          </Button>
        </div>
      </Reveal>
    );
  }

  return (
    <div className="space-y-2">
      <p className="app-text-caption text-muted-foreground" aria-live="polite">
        {formatMessage(t("listingsMapCount"), { n: items.length, total: listings.length })}
      </p>
      <ListingsMap items={items} />
    </div>
  );
}
