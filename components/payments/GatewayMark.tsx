import { Landmark } from "lucide-react";
import { siBinance, siBitcoin, siGooglepay, siTether, type SimpleIcon } from "simple-icons";

import { cn } from "@/lib/utils";

/**
 * Brand marks for payment gateways.
 *
 * - Brands that exist in simple-icons (CC0 data) render their official mark in their official hex.
 * - Brands missing from simple-icons render a filled circle with their first letter in the brand colour.
 * - "Bank Transfer" is a payment type, not a brand, so it gets a neutral bank glyph.
 *
 * Brand names and marks remain trademarks of their owners; they're used here only to identify the payment method.
 */

export type GatewayId =
  | "jazzcash"
  | "easypaisa"
  | "nayapay"
  | "sadapay"
  | "bank"
  | "upi"
  | "gpay"
  | "binance"
  | "usdt"
  | "btc";

type Brand =
  | {
      kind: "icon";
      title: string;
      icon: SimpleIcon;
      /** Wordmark-style icons don't fill the 24×24 square: crop to the mark and draw it wider. */
      wordmark?: { viewBox: string; widthScale: number };
    }
  | {
      kind: "image";
      title: string;
      /** Official mark downloaded from the brand's site and served from /public/payments. */
      src: string;
      /** Intrinsic width ÷ height, used to keep the mark's proportions. */
      aspect: number;
      /** Dark wordmark: render it on a small white chip so it survives the dark UI. */
      tile?: boolean;
    }
  | { kind: "letter"; title: string; letter: string; color: string }
  | { kind: "generic"; title: string };

/*
 * Real marks for the five brands that were previously letter badges.
 * Sources: jazzcash.com.pk, easypaisa.com.pk, nayapay.com, sadapay.pk, npci.org.in (UPI).
 * Brand names and marks remain trademarks of their owners; they identify the payment method only.
 */
const BRANDS: Record<GatewayId, Brand> = {
  jazzcash: { kind: "image", title: "JazzCash", src: "/payments/jazzcash-icon.png", aspect: 1, tile: true },
  easypaisa: { kind: "image", title: "EasyPaisa", src: "/payments/easypaisa-icon.png", aspect: 1, tile: true },
  nayapay: { kind: "image", title: "NayaPay", src: "/payments/nayapay-icon.png", aspect: 1 },
  sadapay: { kind: "image", title: "SadaPay", src: "/payments/sadapay.webp", aspect: 800 / 776 },
  upi: { kind: "image", title: "UPI", src: "/payments/upi.svg", aspect: 99.073 / 35.012, tile: true },
  bank: { kind: "generic", title: "Bank Transfer" },
  // The Google Pay path is a "G Pay" wordmark spanning y 7.23–16.76 of the 24-unit box.
  gpay: { kind: "icon", title: "Google Pay", icon: siGooglepay, wordmark: { viewBox: "0 7.1 24 9.8", widthScale: 1.5 } },
  binance: { kind: "icon", title: "Binance Pay", icon: siBinance },
  usdt: { kind: "icon", title: "Tether (USDT)", icon: siTether },
  btc: { kind: "icon", title: "Bitcoin", icon: siBitcoin },
};

/** WCAG relative luminance of a #RRGGBB colour. */
function luminance(hex: string) {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.replace("#", "").slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Brand marks darker than this would vanish on the #0B0B0C/#1A1A1C surfaces, so they fall back to white. */
const MIN_MARK_LUMINANCE = 0.08;

export function GatewayMark({
  id,
  size = 20,
  className,
  muted = false,
}: {
  /** Built-in brands have real marks; admin-created methods fall back to a neutral glyph. */
  id: GatewayId | (string & {});
  size?: number;
  className?: string;
  /** Desaturate the mark, e.g. for a disabled gateway. */
  muted?: boolean;
}) {
  const brand = BRANDS[id as GatewayId] ?? { kind: "generic" as const, title: id };
  const mutedClass = muted && "opacity-45 grayscale";

  if (brand.kind === "icon") {
    const hex = `#${brand.icon.hex}`;
    const fill = luminance(hex) < MIN_MARK_LUMINANCE ? "#FFFFFF" : hex;
    const wordmark = brand.wordmark;
    const [, , vbW, vbH] = (wordmark?.viewBox ?? "0 0 24 24").split(" ").map(Number);
    const width = wordmark ? Math.round(size * wordmark.widthScale) : size;
    const height = wordmark ? Math.round((width * vbH) / vbW) : size;
    return (
      <svg
        role="img"
        aria-hidden
        viewBox={wordmark?.viewBox ?? "0 0 24 24"}
        width={width}
        height={height}
        className={cn("shrink-0 transition-[filter,opacity] duration-200", mutedClass, className)}
      >
        <path d={brand.icon.path} fill={fill} />
      </svg>
    );
  }

  if (brand.kind === "image") {
    // Square marks stay square and slightly inside the caller's badge; wide lockups (UPI) use the extra width.
    const wide = brand.aspect > 1.4;
    const width = Math.round(size * (wide ? 1.8 : 1.45));
    const height = wide ? Math.round(width / brand.aspect) : width;
    return (
      <span
        aria-hidden
        className={cn(
          "grid shrink-0 place-items-center overflow-hidden transition-[filter,opacity] duration-200",
          brand.tile ? "rounded-[4px] bg-white" : "rounded-[6px]",
          mutedClass,
          className,
        )}
        style={{ width, height }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={brand.src} alt="" className="block max-h-full max-w-full object-contain" loading="lazy" />
      </span>
    );
  }

  if (brand.kind === "letter") {
    // FIX: pick whichever letter colour contrasts more (white failed on EasyPaisa green, UPI orange, JazzCash red).
    const bgL = luminance(brand.color);
    const onWhite = 1.05 / (bgL + 0.05);
    const onInk = (bgL + 0.05) / (luminance("#0B0B0C") + 0.05);
    const text = onInk >= onWhite ? "#0B0B0C" : "#FFFFFF";
    return (
      <span
        aria-hidden
        className={cn(
          "grid shrink-0 place-items-center rounded-full font-bold leading-none transition-[filter,opacity] duration-200",
          mutedClass,
          className,
        )}
        style={{ width: size, height: size, background: brand.color, color: text, fontSize: Math.round(size * 0.55) }}
      >
        {brand.letter}
      </span>
    );
  }

  return (
    <Landmark
      aria-hidden
      width={size}
      height={size}
      className={cn("shrink-0 text-muted-foreground transition-opacity duration-200", muted && "opacity-45", className)}
    />
  );
}

export const gatewayTitle = (id: GatewayId | (string & {})) =>
  BRANDS[id as GatewayId]?.title ?? id;
