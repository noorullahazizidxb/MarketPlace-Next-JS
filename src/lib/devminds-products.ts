/**
 * Single source of truth for the DevMinds product family: the footer
 * "More from DevMinds" cards and the JSON-LD ItemList both read this list.
 * Order and URLs follow the deployed apps list; names and descriptions are
 * refreshed from the CMS on the server (see devminds-products.server.ts).
 * Logo widths are the intrinsic widths of the 32px-tall SVGs in
 * /brand/products (light = blue for light mode, dark = orange for dark mode).
 */

export type LogoVariant = "light" | "dark" | "icon-light" | "icon-dark";

export interface ProductCopy {
  name: string;
  /** Short card descriptor (one line). */
  descriptor: string;
}

export interface DevmindsProduct extends ProductCopy {
  /** Stable id of the deployed app. */
  slug: string;
  /** File prefix of the logos in /brand/products. */
  brandSlug: string;
  /** Slug of the matching CMS liveProducts entry. */
  cmsSlug: string;
  url: string;
  /** Longer description for structured data. */
  description: string;
  /** schema.org applicationCategory; null for non-app sites. */
  category: string | null;
  /** Dari copy shown when the interface language is fa. */
  fa: ProductCopy;
  logoWidths: Record<LogoVariant, number>;
}

export const LOGO_HEIGHT = 32;
/** The footer products grid always fills exactly this many rows on wide screens. */
export const FOOTER_DESKTOP_ROWS = 2;

export const DEVMINDS_PRODUCTS = [
  {
    slug: "marketplace",
    brandSlug: "marketplace",
    cmsSlug: "marketplace-devminds",
    name: "DevMinds Marketplace",
    url: "https://marketplace.devminds.net/",
    descriptor: "Buy, sell & rent online",
    description: "Buy, sell and rent across Afghanistan with moderated listings, search and notifications.",
    category: "ShoppingApplication",
    fa: { name: "بازار DevMinds", descriptor: "خرید، فروش و کرایه آنلاین" },
    logoWidths: { light: 128, dark: 205, "icon-light": 30, "icon-dark": 29 },
  },
  {
    slug: "jobs",
    brandSlug: "jobs",
    cmsSlug: "jobs-devminds",
    name: "DevMinds Jobs",
    url: "https://jobs.devminds.net/",
    descriptor: "Jobs, companies & hiring",
    description: "Kaaryabi jobs platform: search jobs, explore companies and hire professional services.",
    category: "BusinessApplication",
    fa: { name: "کاریابی DevMinds", descriptor: "وظایف، شرکت‌ها و استخدام" },
    logoWidths: { light: 129, dark: 162, "icon-light": 39, "icon-dark": 38 },
  },
  {
    slug: "notes",
    brandSlug: "notes",
    cmsSlug: "devminds-notes",
    name: "DevMinds Notes",
    url: "https://notes.devminds.net/",
    descriptor: "Free note-taking app",
    description: "Free online note taking with rich text, tags, favorites, instant search and sync.",
    category: "ProductivityApplication",
    fa: { name: "یادداشت‌های DevMinds", descriptor: "اپ رایگان یادداشت‌برداری" },
    logoWidths: { light: 131, dark: 170, "icon-light": 36, "icon-dark": 36 },
  },
  {
    slug: "budget-manager",
    brandSlug: "budget-manager",
    cmsSlug: "budget-manager",
    name: "DevMinds Budget App",
    url: "https://budget-manager.devminds.net/",
    descriptor: "Budget planning & tracking",
    description: "Free budget planner: allocate a budget across categories, log expenses and track utilization.",
    category: "FinanceApplication",
    fa: { name: "برنامهٔ بودجهٔ DevMinds", descriptor: "برنامه‌ریزی و پیگیری بودجه" },
    logoWidths: { light: 414, dark: 383, "icon-light": 29, "icon-dark": 27 },
  },
  {
    slug: "ourworks",
    brandSlug: "ourworks",
    cmsSlug: "devminds-our-works",
    name: "DevMinds Works",
    url: "https://ourworks.devminds.net/",
    descriptor: "Case studies & shipped work",
    description: "Showcase of DevMinds projects: web platforms, mobile apps and products.",
    category: "WebApplication",
    fa: { name: "کارهای DevMinds", descriptor: "نمونه‌کارها و پروژه‌ها" },
    logoWidths: { light: 320, dark: 297, "icon-light": 29, "icon-dark": 27 },
  },
  {
    slug: "devminds-main-site",
    brandSlug: "portfolio",
    cmsSlug: "devminds-main-site",
    name: "DevMinds Portfolio & CMS",
    url: "https://devminds.net/",
    descriptor: "Digital product studio",
    description: "Noorullah Azizi's DevMinds portfolio (v1/v2/v3) with its headless CMS.",
    category: null,
    fa: { name: "پورتفولیو و CMS DevMinds", descriptor: "استودیوی محصولات دیجیتال" },
    logoWidths: { light: 98, dark: 116, "icon-light": 38, "icon-dark": 38 },
  },
  {
    slug: "noor",
    brandSlug: "noor",
    cmsSlug: "noor-portfolio",
    name: "Noor — Senior Software Engineer",
    url: "https://noor.devminds.net/",
    descriptor: "3D engineering portfolio",
    description: "Senior software engineer and system architect portfolio with 3D, case studies and motion.",
    category: null,
    fa: { name: "Noor — انجنیر ارشد نرم‌افزار", descriptor: "پورتفولیوی سه‌بعدی انجنیری" },
    logoWidths: { light: 129, dark: 163, "icon-light": 34, "icon-dark": 34 },
  },
  {
    slug: "ai-meta-cleaner",
    brandSlug: "ai-meta-cleaner",
    cmsSlug: "ai-meta-cleaner",
    name: "AI Meta Cleaner",
    url: "https://ai-meta-cleaner.devminds.net/",
    descriptor: "Image metadata scrubber",
    description: "100% client-side inspector and remover for EXIF, XMP, IPTC, C2PA and AI prompt metadata.",
    category: "SecurityApplication",
    fa: { name: "AI Meta Cleaner", descriptor: "پاک‌کنندهٔ متادیتای عکس" },
    logoWidths: { light: 148, dark: 227, "icon-light": 32, "icon-dark": 32 },
  },
  {
    slug: "kinetic",
    brandSlug: "kinetic",
    cmsSlug: "kinetic-ai",
    name: "KineticAI",
    url: "https://kinetic.devminds.net/",
    descriptor: "AI fitness & form coach",
    description: "AI fitness coach: workout split generator, multimodal meal scans and real-time form coaching.",
    category: "HealthApplication",
    fa: { name: "KineticAI", descriptor: "مربی هوشمند تناسب اندام" },
    logoWidths: { light: 127, dark: 183, "icon-light": 28, "icon-dark": 28 },
  },
  {
    slug: "freelanceos",
    brandSlug: "freelanceos",
    cmsSlug: "freelanceos",
    name: "FreelanceOS",
    url: "https://freelanceos.devminds.net/",
    descriptor: "Contracts, receipts & scope",
    description: "AI freelancer workspace: contract generator, receipt OCR and scope-creep shield.",
    category: "BusinessApplication",
    fa: { name: "FreelanceOS", descriptor: "قرارداد، رسید و محدودهٔ کار" },
    logoWidths: { light: 129, dark: 206, "icon-light": 25, "icon-dark": 25 },
  },
  {
    slug: "viralmatrix",
    brandSlug: "viralmatrix",
    cmsSlug: "viralmatrix",
    name: "ViralMatrix AI",
    url: "https://viralmatrix.devminds.net/",
    descriptor: "Videos to vertical shorts",
    description: "Turn long-form videos into viral hooks, threads and 9:16 vertical shorts.",
    category: "MultimediaApplication",
    fa: { name: "ViralMatrix AI", descriptor: "تبدیل ویدیو به کلیپ عمودی" },
    logoWidths: { light: 129, dark: 195, "icon-light": 32, "icon-dark": 32 },
  },
  {
    slug: "careerforge",
    brandSlug: "careerforge",
    cmsSlug: "careerforge",
    name: "CareerForge AI",
    url: "https://careerforge.devminds.net/",
    descriptor: "AI resume builder",
    description: "Executive resume builder with ATS keyword optimization and a job application copilot.",
    category: "BusinessApplication",
    fa: { name: "CareerForge AI", descriptor: "رزومه‌ساز هوشمند" },
    logoWidths: { light: 131, dark: 208, "icon-light": 34, "icon-dark": 34 },
  },
  {
    slug: "date-converter",
    brandSlug: "date-converter",
    cmsSlug: "date-converter",
    name: "DevMinds Date Converter",
    url: "https://date-converter.devminds.net/",
    descriptor: "Every calendar, one moment.",
    description: "Convert between Gregorian, Solar Hijri, Islamic Hijri and Chinese lunar calendars.",
    category: "UtilitiesApplication",
    fa: { name: "تبدیل تاریخ DevMinds", descriptor: "هر تقویم، یک لحظه." },
    logoWidths: { light: 401, dark: 372, "icon-light": 32, "icon-dark": 32 },
  },
  {
    slug: "restaurant-maps",
    brandSlug: "restaurant-maps",
    cmsSlug: "restaurant-maps",
    name: "Restaurant Maps",
    url: "https://resturant-maps.devminds.net/",
    descriptor: "Find restaurants on a map",
    description: "Discover restaurants, menus and services nearby with reviews and Google Maps directions.",
    category: "TravelApplication",
    fa: { name: "نقشهٔ رستورانت‌ها", descriptor: "یافتن رستورانت روی نقشه" },
    logoWidths: { light: 410, dark: 381, "icon-light": 26, "icon-dark": 26 },
  },
  {
    slug: "talabat-clone",
    brandSlug: "talabat",
    cmsSlug: "talabat-clone",
    name: "Talabat Clone",
    url: "https://talabatclone.vercel.app/",
    descriptor: "Food delivery UI demo",
    description: "Food delivery UI inspired by Talabat with runtime themes, restaurants and menus.",
    category: "ShoppingApplication",
    fa: { name: "کلون Talabat", descriptor: "نمونهٔ رابط سفارش غذا" },
    logoWidths: { light: 138, dark: 215, "icon-light": 40, "icon-dark": 40 },
  },
  {
    slug: "calc",
    brandSlug: "calc",
    cmsSlug: "basic-calculator",
    name: "Basic Calculator",
    url: "https://calc-seven-rho.vercel.app/",
    descriptor: "Simple online calculator",
    description: "Fast, accessible basic calculator with light and dark themes.",
    category: "UtilitiesApplication",
    fa: { name: "ماشین حساب ساده", descriptor: "ماشین حساب آنلاین ساده" },
    logoWidths: { light: 127, dark: 190, "icon-light": 27, "icon-dark": 27 },
  },
] as const satisfies readonly DevmindsProduct[];

export type ProductSlug = (typeof DEVMINDS_PRODUCTS)[number]["slug"];

export function productLogoSrc(brandSlug: string, variant: LogoVariant): string {
  return `/brand/products/${brandSlug}-${variant}.svg`;
}

/** Columns needed so the footer products grid fills exactly FOOTER_DESKTOP_ROWS rows. */
export function footerDesktopColumns(total: number): number {
  return Math.max(1, Math.ceil(total / FOOTER_DESKTOP_ROWS));
}

/** Localised card copy: Dari from the registry, otherwise the (CMS-refreshed) English copy. */
export function productCopy(product: DevmindsProduct, english: boolean): ProductCopy {
  return english ? { name: product.name, descriptor: product.descriptor } : product.fa;
}

/** schema.org ItemList of the product family, embedded in the root JSON-LD graph. */
export function devmindsProductsJsonLd(products: readonly DevmindsProduct[]) {
  return {
    "@type": "ItemList",
    name: "More from DevMinds",
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": product.category ? "SoftwareApplication" : "WebSite",
        name: product.name,
        url: product.url,
        description: product.description,
        ...(product.category ? { applicationCategory: product.category, operatingSystem: "Web" } : {}),
      },
    })),
  };
}
