"use client";

import { useRef, useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useForm, useWatch, Controller, type Resolver } from "react-hook-form";
import { TextInputField } from "@/components/ui/atoms/shadcn/TextInputField";
import { TextareaField } from "@/components/ui/atoms/shadcn/textarea";
import { SelectField } from "@/components/ui/atoms/shadcn/SelectField";
import { Button } from "@/components/ui/molecules/button";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useApiGet, useApiMutation } from "@/lib/api-hooks";
import { useAuthStore } from "@/store/auth.store";
import { useListingsStore } from "@/store/listings.store";
import { Card } from "@/components/ui/molecules/card";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import {
  Type as TypeIcon,
  FileText,
  DollarSign,
  Check,
  ArrowLeft,
  UploadCloud,
  X,
} from "lucide-react";
import { asset } from "@/lib/assets";
import { useLanguage } from "@/components/providers/language-provider";
import Image from "next/image";
import { ObjectUrlImage } from "@/components/ui/atoms/object-url-image";
import { LocationPicker } from "@/components/listings/location-picker";
import {
  isCoordinatePairConsistent,
  listingCoordinatesShape,
  toLatLng,
  type LatLng,
} from "@/lib/geo/coordinates";
import { locationLabelSchema } from "@/lib/geo/location-label";
import { buildListingFormData } from "@/lib/listing-payload";
import { LISTING_CREATE_STEP_TITLE_KEYS } from "@/lib/listing-create-steps";
import { formatMessage } from "@/lib/i18n";

const schema = z
  .object({
    title: z.string().min(3),
    description: z.string().min(10),
    listingType: z.enum(["RENT", "SALE"]),
    price: z.coerce.number().positive(),
    currency: z.enum(["USD", "AFG", "EUR"]).default("AFG"),
    location: z.string().min(2),
    address: locationLabelSchema,
    ...listingCoordinatesShape,
    categoryId: z.coerce.number().int().positive(),
    // images is optional here; we validate presence at runtime so edits that keep existing images pass
    images: z.any().optional(),
  })
  .refine(isCoordinatePairConsistent, { message: "mapCoordinatePair", path: ["latitude"] });

type FormData = z.infer<typeof schema>;
type ExistingImage = { id?: string; url: string };

export default function CreateListingPage() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const { t } = useLanguage();
  const [pickedType, setPickedType] = useState<"RENT" | "SALE" | null>(null);
  const [pickedCategory, setPickedCategory] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [imagesPreview, setImagesPreview] = useState<File[]>([]);
  const [imagesLocalError, setImagesLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { data: categories } = useApiGet<any>(["categories"], "/categories");
  const cats: { id: number; name: string }[] = Array.isArray(categories)
    ? categories
    : categories
      ? [categories]
      : [];

  // Fetch representatives to populate location regions
  const { data: reps } = useApiGet<any>(
    ["representatives"],
    "/representatives"
  );
  const regions: string[] = useMemo(() => {
    const items = Array.isArray(reps) ? reps : reps?.data ?? [];
    if (!Array.isArray(items)) return [];
    const set = new Set<string>();
    items.forEach((r: any) => {
      const region = r?.region;
      if (region) set.add(region);
    });
    return Array.from(set).sort();
  }, [reps]);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
  } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: { latitude: null, longitude: null, address: "" },
  });
  const latitude = useWatch({ control, name: "latitude" });
  const longitude = useWatch({ control, name: "longitude" });
  const pickedPoint = useMemo(() => toLatLng(latitude, longitude), [latitude, longitude]);
  const setPickedPoint = (point: LatLng | null) => {
    setValue("latitude", point?.lat ?? null, { shouldDirty: true, shouldValidate: true });
    setValue("longitude", point?.lng ?? null, { shouldDirty: true, shouldValidate: true });
  };

  const createListing = useApiMutation<any>("post", "/listings");
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const editListingFetch = useApiGet<any>(
    editId ? ["listing-edit", editId] : null,
    editId ? `/listings/${editId}` : ""
  );
  const editListingMutation = useApiMutation<any>(
    "patch",
    editId ? `/listings/${editId}` : "/listings/0"
  );

  const [removedExisting, setRemovedExisting] = useState<string[]>([]);
  const initialExistingImages = useMemo<ExistingImage[]>(() => {
    if (!editId) return [];
    const d = editListingFetch.data;
    const L = Array.isArray(d) ? d[0] : d;
    const imgs: ExistingImage[] = Array.isArray(L?.images)
      ? L.images.map((i: any) => ({
        id: i?.id != null ? String(i.id) : i?.key != null ? String(i.key) : undefined,
        url: i?.url ?? i,
      }))
      : [];
    return imgs.filter((x: any) => x?.url);
  }, [editId, editListingFetch.data]);

  /** The pin saved on the listing being edited; removing it sends a clear. */
  const savedPoint = useMemo<LatLng | null>(() => {
    if (!editId) return null;
    const d = editListingFetch.data;
    const L = Array.isArray(d) ? d[0] : d;
    return toLatLng(L?.latitude, L?.longitude);
  }, [editId, editListingFetch.data]);

  const existingImages = useMemo(() => {
    return initialExistingImages.filter((img) => {
      if (img.id) return !removedExisting.includes(String(img.id));
      return !removedExisting.includes(`url:${img.url}`);
    });
  }, [initialExistingImages, removedExisting]);
  const profileFetch = useApiMutation<any>("get", "/auth/profile");

  const setUser = useAuthStore((s) => s.setUser);
  const setListings = useListingsStore((s) => s.set);

  const onSubmit = async (data: FormData) => {
    setError(null);
    try {
      // Validate images presence using only imagesPreview (new) + existingImages (edit)
      if (imagesPreview.length === 0 && (!editId || existingImages.length === 0)) {
        setError("Add at least one image");
        return;
      }
      const fd = buildListingFormData(
        data,
        {
          newImages: imagesPreview,
          removedImageIds: removedExisting.filter((x) => !x.startsWith("url:")),
        },
        editId ? { kind: "update", savedPoint } : { kind: "create" },
      );

      if (editId && editListingMutation) {
        await editListingMutation.mutateAsync(fd);
      } else {
        await createListing.mutateAsync(fd);
      }
      // Refresh profile (user + listings) after successful creation
      try {
        const profileRes = await profileFetch.mutateAsync(undefined as any);
        const body = (profileRes as any)?.data ?? profileRes;
        const user = body?.user ?? body?.data?.user ?? body;
        const listings =
          body?.listings ??
          body?.data?.listings ??
          (Array.isArray(body) ? body : []);
        try {
          setUser(user ?? null);
        } catch (e) {
          console.warn("Failed to set user in store", e);
        }
        try {
          setListings(Array.isArray(listings) ? listings : []);
        } catch (e) {
          console.warn("Failed to set listings in store", e);
        }
      } catch (err) {
        console.warn("Failed to refresh profile after creating listing", err);
      }
      reset();
      setImagesPreview([]);
      setPickedType(null);
      setPickedCategory(null);
      setRemovedExisting([]);
      setStep(1);
    } catch (e: any) {
      setError(e?.message || "Failed to create listing");
    }
  };

  const onFormErrors = (errs: any) => {
    console.warn("Form validation errors:", errs);
    // pick first error message
    try {
      const firstKey = Object.keys(errs)[0];
      const msg = errs[firstKey]?.message || JSON.stringify(errs[firstKey]);
      setError(msg || "Validation failed");
    } catch (e) {
      setError("Validation failed");
    }
    window.scrollTo?.({ top: 0, behavior: "smooth" });
  };

  // Prefill when editing
  useEffect(() => {
    if (!editId) return;
    const d = editListingFetch.data;
    if (!d) return;
    const L = Array.isArray(d) ? d[0] : d;
    try {
      setValue("title", L.title || "");
      setValue("description", L.description || "");
      setValue("price", L.price ?? 0);
      setValue("currency", L.currency || "AFG");
      setValue("location", L.location || "");
      setValue("address", L.address || "");
      const point = toLatLng(L.latitude, L.longitude);
      setValue("latitude", point?.lat ?? null);
      setValue("longitude", point?.lng ?? null);
      setValue("categoryId", L.categoryId ?? L.category?.id ?? null);
      setValue("listingType", L.listingType || "RENT");
      // Keep current step; user can continue through guided flow.
    } catch (e) {
      console.warn("Failed to prefill edit listing", e);
    }
  }, [editId, editListingFetch.data, setValue]);

  const renderStep1 = () => (
    <div className="space-y-[var(--space-gap)]">
      <h2 className="app-text-caption font-semibold uppercase tracking-widest text-[var(--foreground)]/50">
        {t("listingsCreateStep1Title")}
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {(["RENT", "SALE"] as const).map((typeKey) => (
          <motion.button
            key={typeKey}
            type="button"
            whileTap={{ scale: 0.97 }}
            className={cn(
              "h-20 rounded-2xl border-2 bg-[var(--card)]/60 backdrop-blur-sm hover:bg-[var(--primary)]/5 transition-all relative overflow-hidden",
              pickedType === typeKey
                ? "border-[var(--primary)]/60 bg-[var(--primary)]/5 shadow-[0_0_0_4px_color-mix(in oklab, var(--primary) 8%, transparent)]"
                : "border-[var(--border)]/40"
            )}
            onClick={() => {
              setPickedType(typeKey);
              setValue("listingType", typeKey);
              setStep(2);
            }}
          >
            {pickedType === typeKey && (
              <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--primary)]/40 to-transparent" />
            )}
            <span
              className={cn(
                "app-text-body font-bold",
                pickedType === typeKey
                  ? "text-[var(--primary)]"
                  : "text-[var(--foreground)]"
              )}
            >
              {typeKey === "RENT"
                ? t("listingsCreateOptionRent")
                : t("listingsCreateOptionSale")}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-[var(--space-gap)]">
      <h2 className="app-text-caption font-semibold uppercase tracking-widest text-[var(--foreground)]/50">
        {t("listingsCreateStep2Title")}
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {cats.slice(0, 12).map((c) => (
          <motion.button
            key={c.id}
            type="button"
            whileTap={{ scale: 0.97 }}
            className={cn(
              "h-14 rounded-2xl border-2 app-text-body bg-[var(--card)]/60 backdrop-blur-sm hover:bg-[var(--primary)]/5 transition-all relative overflow-hidden",
              pickedCategory === c.id
                ? "border-[var(--primary)]/60 bg-[var(--primary)]/5 font-semibold text-[var(--primary)]"
                : "border-[var(--border)]/40 font-medium"
            )}
            onClick={() => {
              setPickedCategory(c.id);
              setValue("categoryId", c.id);
              setStep(3);
            }}
          >
            {pickedCategory === c.id && (
              <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--primary)]/40 to-transparent" />
            )}
            {c.name}
          </motion.button>
        ))}
      </div>
      <div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setStep(1)}
          LeftIcon={ArrowLeft}
        >
          Back
        </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-[var(--space-gap)]">
      <h2 className="app-text-caption font-semibold uppercase tracking-widest text-[var(--foreground)]/50">
        {t("listingsCreateStep3Title")}
      </h2>
      <div
        className={cn(
          "p-[var(--space-card)] rounded-2xl border-2 border-dashed bg-[var(--card)]/40 backdrop-blur-sm transition-colors",
          imagesLocalError ? "border-destructive/40" : "border-[var(--border)]/40 hover:border-[var(--primary)]/30"
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const files = Array.from(e.dataTransfer.files).filter((f) =>
            f.type.startsWith("image/")
          );
          if (files.length) {
            const combo = [...imagesPreview, ...files];
            const seen = new Set<string>();
            const dedup: File[] = [];
            combo.forEach((f) => {
              const key = `${f.name}_${f.size}_${f.lastModified}`;
              if (!seen.has(key)) {
                seen.add(key);
                dedup.push(f);
              }
            });
            setImagesPreview(dedup);
            setValue("images", dedup as any, { shouldValidate: true });
            setImagesLocalError(null);
          }
        }}
      >
        <div className="text-center space-y-3">
          <UploadCloud className="size-8 mx-auto text-[var(--foreground)]/25" />
          <p className="app-text-body text-[var(--foreground)]/50">
            {t("listingsCreateImagesDragDrop")}
          </p>
          <div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              {t("listingsCreateImagesBrowse")}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              name="images"
              aria-label="Upload images"
              onChange={(e) => {
                const files = Array.from(e.target.files || []).filter((f) =>
                  f.type.startsWith("image/")
                );
                const combo = [...imagesPreview, ...files];
                const seen = new Set<string>();
                const dedup: File[] = [];
                combo.forEach((f) => {
                  const key = `${f.name}_${f.size}_${f.lastModified}`;
                  if (!seen.has(key)) {
                    seen.add(key);
                    dedup.push(f);
                  }
                });
                setImagesPreview(dedup);
                setValue("images", dedup as any, { shouldValidate: true });
                setImagesLocalError(null);
              }}
            />
          </div>
        </div>
        {imagesPreview.length > 0 && (
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
            {imagesPreview.map((f, i) => {
              return (
                <div
                  key={`${f.name}-${f.lastModified}`}
                  className="relative rounded-xl overflow-hidden border border-[var(--border)]/40 bg-[var(--card)] shadow-sm"
                >
                  <div className="relative h-28 w-full">
                    <ObjectUrlImage
                      file={f}
                      alt={`Preview of ${f.name}`}
                      className="object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${f.name}`}
                    className="absolute top-1.5 right-1.5 size-6 rounded-lg bg-[var(--background)]/80 backdrop-blur border border-[var(--border)]/50 flex items-center justify-center text-[var(--foreground)]/50 hover:text-destructive transition-colors"
                    onClick={() => {
                      const next = imagesPreview.filter((_, idx) => idx !== i);
                      setImagesPreview(next);
                      setValue("images", next as any, { shouldValidate: true });
                    }}
                  >
                    <X className="size-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
        {existingImages.length > 0 && (
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
            {existingImages.map((img: ExistingImage, i: number) => (
              <div
                key={img.url + i}
                className="relative h-28 rounded-xl overflow-hidden border border-[var(--border)]/40 bg-[var(--card)] shadow-sm"
              >
                <Image
                  src={asset(img.url)}
                  alt={`Image ${i + 1}`}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover"
                />
                <button
                  type="button"
                  aria-label={`Remove image ${i + 1}`}
                  className="absolute top-1.5 right-1.5 size-6 rounded-lg bg-[var(--background)]/80 backdrop-blur border border-[var(--border)]/50 flex items-center justify-center text-[var(--foreground)]/50 hover:text-destructive transition-colors"
                  onClick={() => {
                    const marker = img.id ? String(img.id) : `url:${img.url}`;
                    setRemovedExisting((s) =>
                      s.includes(marker) ? s : [...s, marker]
                    );
                  }}
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        {(imagesLocalError || (errors as any)?.images?.message) && (
          <p className="mt-2 app-text-body text-destructive">
            {imagesLocalError || (errors as any)?.images?.message}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setStep(2)}
          LeftIcon={ArrowLeft}
        >
          Back
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => {
            if (imagesPreview.length === 0 && existingImages.length === 0) {
              setImagesLocalError("Add at least one image");
              return;
            }
            setImagesLocalError(null);
            setStep(4);
          }}
        >
          Continue
        </Button>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <form
      onSubmit={handleSubmit(onSubmit, onFormErrors)}
      className="grid grid-cols-1 md:grid-cols-2 gap-[var(--space-gap)]"
    >
      <div className="md:col-span-2">
        <Controller
          name="title"
          control={control}
          render={({ field }) => (
            <TextInputField
              label="Title *"
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.title?.message}
              icon={<TypeIcon className="size-4" />}
            />
          )}
        />
      </div>
      <div className="md:col-span-2">
        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <TextareaField
              label="Description *"
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              rows={5}
              error={errors.description?.message}
              icon={<FileText className="size-4" />}
            />
          )}
        />
      </div>
      <div>
        <Controller
          name="price"
          control={control}
          render={({ field }) => (
            <TextInputField
              label="Price *"
              type="number"
              step="0.01"
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.price?.message}
              icon={<DollarSign className="size-4" />}
            />
          )}
        />
      </div>
      <div>
        <Controller
          name="currency"
          control={control}
          render={({ field }) => (
            <SelectField
              label="Currency *"
              value={field.value ?? "AFG"}
              onChange={field.onChange}
              onBlur={field.onBlur}
              options={[
                { value: "USD", label: "USD" },
                { value: "AFG", label: "AFG" },
                { value: "EUR", label: "EUR" },
              ]}
              placeholder="Select currency"
            />
          )}
        />
      </div>
      <div>
        <Controller
          name="location"
          control={control}
          render={({ field }) => (
            <SelectField
              label="Location *"
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.location?.message}
              options={regions.map((r) => ({ value: r, label: r }))}
              placeholder="Select a region"
            />
          )}
        />
      </div>
      <div className="min-w-0 md:col-span-2">
        <Controller
          name="address"
          control={control}
          render={({ field }) => (
            <LocationPicker
              value={pickedPoint}
              onChange={setPickedPoint}
              address={field.value ?? ""}
              onAddressChange={field.onChange}
              onAddressBlur={field.onBlur}
              addressError={errors.address?.message ? t(errors.address.message) : undefined}
              coordinateError={errors.latitude?.message ? t(errors.latitude.message) : undefined}
            />
          )}
        />
      </div>
      {error && <p className="text-destructive app-text-body md:col-span-2">{error}</p>}
      <div className="md:col-span-2 flex gap-2 pt-1">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setStep(3)}
          LeftIcon={ArrowLeft}
        >
          Back
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={
            isSubmitting ||
            createListing.isPending ||
            editListingMutation.isPending
          }
          loading={
            isSubmitting ||
            createListing.isPending ||
            editListingMutation.isPending
          }
        >
          {editId ? "Update" : "Create"}
        </Button>
      </div>
    </form>
  );

  const progressWidthClass = ["w-1/4", "w-2/4", "w-3/4", "w-full"][step - 1];
  const progressPct = ["25%", "50%", "75%", "100%"][step - 1];
  const stepLabels = LISTING_CREATE_STEP_TITLE_KEYS.map((key) => t(key));

  return (
    <div className="min-h-screen items-center justify-center app-shell-page" data-app-page="listings-create">
      <div className="mx-auto w-full max-w-3xl">
        <Card className="relative overflow-hidden p-[var(--space-card)] rounded-[2rem] border border-[var(--border)]/40 bg-[var(--card)]/80 backdrop-blur-2xl shadow-token-lg">
          {/* shimmer top line */}
          <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-overlay-light/15 to-transparent" />

          {/* Header */}
          <div className="flex items-center gap-3 mb-5">
            <div className="size-9 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center shrink-0">
              <TypeIcon className="size-4 text-[var(--primary)]" />
            </div>
            <div>
              <h1 className="app-text-body font-bold leading-tight">
                {editId ? t("editListing") || "Edit Listing" : t("createListing") || "Create Listing"}
              </h1>
              <p className="app-text-caption text-[var(--foreground)]/40">
                {stepLabels[step - 1]} — {formatMessage(t("listingsCreateStepProgress"), { step, total: stepLabels.length })}
              </p>
            </div>
          </div>

          {/* Stepper */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              {([1, 2, 3, 4] as const).map((i, idx) => (
                <div key={i} className="flex items-center" style={{ flex: idx < 3 ? "1 1 0%" : "0 0 auto" }}>
                  <div className="flex flex-col items-center gap-1">
                    <motion.div
                      animate={{
                        backgroundColor:
                          i <= step ? "var(--primary)" : "transparent",
                        borderColor:
                          i <= step ? "var(--primary)" : "var(--border)",
                      }}
                      transition={{ duration: 0.2 }}
                      className="size-7 rounded-xl border-2 flex items-center justify-center app-text-caption font-bold shrink-0"
                    >
                      <motion.span
                        animate={{ opacity: 1 }}
                        className={
                          i < step
                            ? "text-[var(--primary-foreground)]"
                            : i === step
                              ? "text-[var(--primary-foreground)]"
                              : "text-[var(--foreground)]/40"
                        }
                      >
                        {i < step ? <Check className="size-3" /> : i}
                      </motion.span>
                    </motion.div>
                    <span
                      className={cn(
                        "app-text-micro hidden sm:block whitespace-nowrap",
                        i === step
                          ? "text-[var(--foreground)] font-medium"
                          : "text-[var(--foreground)]/35"
                      )}
                    >
                      {stepLabels[i - 1]}
                    </span>
                  </div>
                  {idx < 3 && (
                    <div className="relative flex-1 h-0.5 mx-2 mb-4">
                      <div className="absolute inset-0 rounded-full bg-[var(--border)]/25" />
                      <motion.div
                        className="absolute inset-0 rounded-full bg-[var(--primary)]"
                        animate={{ scaleX: i < step ? 1 : 0 }}
                        style={{ originX: 0 }}
                        transition={{ duration: 0.25 }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="h-1 rounded-full bg-[var(--muted)]/20 overflow-hidden">
              <motion.div
                animate={{ width: progressPct }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
                className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--primary)]/60"
              />
            </div>
          </div>

          <div className="space-y-[var(--space-gap)]">
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
          </div>
        </Card>
      </div>
    </div>
  );
}
