"use client";

import { useCallback, useState } from "react";
import { useAdConsent } from "./AdConsentProvider";

type AdFormat = "banner" | "rectangle" | "in-article";

type AdSlotProps = {
  format: AdFormat;
};

const formatHeights: Record<AdFormat, string> = {
  banner: "h-[90px]",
  rectangle: "h-[250px]",
  "in-article": "h-[180px]",
};

const slotIds: Record<AdFormat, string> = {
  banner: process.env.NEXT_PUBLIC_ADSENSE_BANNER_SLOT?.trim() ?? "",
  rectangle: process.env.NEXT_PUBLIC_ADSENSE_RECTANGLE_SLOT?.trim() ?? "",
  "in-article": process.env.NEXT_PUBLIC_ADSENSE_IN_ARTICLE_SLOT?.trim() ?? "",
};

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, never>>;
  }
}

export default function AdSlot({ format }: AdSlotProps) {
  const { choice, scriptReady, scriptError } = useAdConsent();
  const [pushError, setPushError] = useState(false);
  const adsClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() ?? "";
  const slotId = slotIds[format];
  const canRenderAd = Boolean(adsClient && slotId && choice === "accepted");

  const adRef = useCallback(
    (element: HTMLElement | null) => {
      if (!element || !canRenderAd || !scriptReady) {
        return;
      }

      window.adsbygoogle = window.adsbygoogle || [];
      try {
        window.adsbygoogle.push({});
        setPushError(false);
      } catch {
        setPushError(true);
      }
    },
    [canRenderAd, scriptReady],
  );

  return (
    <aside
      aria-label="Advertisement"
      className={`flex w-full items-center justify-center overflow-hidden text-sm text-muted ${formatHeights[format]} ${
        canRenderAd
          ? ""
          : "border border-dashed border-line"
      }`}
    >
      {canRenderAd ? (
        scriptError || pushError ? (
          <span role="status">ADVERTISEMENT · Ad could not be loaded</span>
        ) : (
          <ins
            ref={adRef}
            className="adsbygoogle block w-full"
            style={{ display: "block", minHeight: "100%" }}
            data-ad-client={adsClient}
            data-ad-slot={slotId}
            data-ad-format={format === "in-article" ? "fluid" : "auto"}
            data-ad-layout={format === "in-article" ? "in-article" : undefined}
            data-full-width-responsive="true"
          />
        )
      ) : (
        <span className="font-mono text-xs uppercase tracking-wide">
          ADVERTISEMENT
        </span>
      )}
    </aside>
  );
}
