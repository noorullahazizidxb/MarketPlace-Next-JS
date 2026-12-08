"use client";

import "./devminds-products.css";

import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { reveal, revealGroup, revealViewport } from "@/lib/motion";
import { useLanguage } from "@/components/providers/language-provider";
import { formatMessage } from "@/lib/i18n";
import {
  LOGO_HEIGHT,
  footerDesktopColumns,
  productCopy,
  productLogoSrc,
  type DevmindsProduct,
  type ProductCopy,
  type ProductSlug,
} from "@/lib/devminds-products";

interface DevmindsProductsProps {
  /** The product this app is; highlighted as "You are here". */
  current: ProductSlug;
  /** Registry merged with CMS copy on the server (see loadDevmindsProducts). */
  products: readonly DevmindsProduct[];
}

type GridStyle = CSSProperties & { "--dmp-cols": number };

function ProductIcon({ product }: Readonly<{ product: DevmindsProduct }>) {
  return (
    <span className="dmp-icon" aria-hidden="true">
      {(["icon-light", "icon-dark"] as const).map((variant) => (
        // eslint-disable-next-line @next/next/no-img-element -- static SVG logos need no optimisation
        <img
          key={variant}
          className={`dmp-img ${variant === "icon-light" ? "dmp-light" : "dmp-dark"}`}
          src={productLogoSrc(product.brandSlug, variant)}
          alt=""
          width={product.logoWidths[variant]}
          height={LOGO_HEIGHT}
          loading="lazy"
          decoding="async"
        />
      ))}
    </span>
  );
}

function ArrowIcon() {
  return (
    <svg className="dmp-arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CardBody({ product, copy, badge }: Readonly<{ product: DevmindsProduct; copy: ProductCopy; badge?: string }>) {
  return (
    <>
      <span className="dmp-head">
        <ProductIcon product={product} />
        {badge ? <span className="dmp-badge">{badge}</span> : <ArrowIcon />}
      </span>
      <span className="dmp-text">
        <span className="dmp-name">{copy.name}</span>
        <span className="dmp-desc">{copy.descriptor}</span>
      </span>
    </>
  );
}

/** "More from DevMinds" footer section: every deployed DevMinds app in two even rows on wide screens. */
export function DevmindsProducts({ current, products }: Readonly<DevmindsProductsProps>) {
  const { t, locale } = useLanguage();
  const english = locale === "en";
  const gridStyle: GridStyle = { "--dmp-cols": footerDesktopColumns(products.length) };
  const currentLabel = t("devmindsYouAreHere");
  const newTabLabel = t("opensInNewTab");

  return (
    <nav className="dmp" aria-labelledby="dmp-title">
      <div className="dmp-header">
        <h2 id="dmp-title" className="dmp-title">{t("moreFromDevminds")}</h2>
        <p className="dmp-count">{formatMessage(t("devmindsLiveApps"), { n: products.length })}</p>
      </div>
      <motion.ul
        className="dmp-grid"
        style={gridStyle}
        variants={revealGroup}
        initial="hidden"
        whileInView="visible"
        viewport={revealViewport}
      >
        {products.map((product) => {
          const copy = productCopy(product, english);
          const isCurrent = product.slug === current;
          return (
            <motion.li key={product.slug} className="dmp-item" variants={reveal}>
              {isCurrent ? (
                <div className="dmp-card dmp-card--current" aria-current="page">
                  <CardBody product={product} copy={copy} badge={currentLabel} />
                </div>
              ) : (
                <a
                  className="dmp-card"
                  href={product.url}
                  target="_blank"
                  rel="noopener"
                  aria-label={`${copy.name}: ${copy.descriptor} (${newTabLabel})`}
                >
                  <CardBody product={product} copy={copy} />
                </a>
              )}
            </motion.li>
          );
        })}
      </motion.ul>
    </nav>
  );
}
