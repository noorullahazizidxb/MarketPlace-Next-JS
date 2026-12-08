"use client";

import { usePathname } from "next/navigation";
import type { DevmindsProduct } from "@/lib/devminds-products";
import Footer from "./footer";

export default function SiteFooter({ products }: Readonly<{ products: readonly DevmindsProduct[] }>) {
  const pathname = usePathname();
  if (!pathname) return null;
  if (pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up"))
    return null;
  return <Footer products={products} />;
}
