"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { SelectedKeyItem } from "@/types/key";

export type KeyLabelItem = SelectedKeyItem & {
  department_name?: string | null;
  subdepartment_name?: string | null;
  sector_name?: string | null;
  subsector_name?: string | null;
};

export interface KeyLabelCardProps {
  keyItem: KeyLabelItem;
  faepaLogoSrc?: string;
  /** Força a exibição da flag de COPIA na etiqueta */
  isCopy?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

function formatKeyNumber(keyItem: SelectedKeyItem): string {
  const raw = (keyItem.key_number || "").trim();
  if (!raw) return keyItem.identifier_code;
  const digitsOnly = raw.replace(/\D+/g, "");
  if (digitsOnly) {
    return `Nº ${digitsOnly.padStart(3, "0")}`;
  }
  return `Nº ${raw.toUpperCase()}`;
}

function QrCodeImage({
  src,
  altText,
}: {
  src: string;
  altText: string;
}) {
  const isImageSrc =
    src.startsWith("data:image/") ||
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    src.startsWith("/");

  if (!isImageSrc) {
    return <div className="w-full h-full bg-white" />;
  }

  return (
    <img
      src={src}
      alt={altText}
      className="w-full h-full object-contain block bg-white"
    />
  );
}

interface InfoTextsProps {
  keyItem: KeyLabelItem;
  scale: number;
  showCopyFlag: boolean;
}

function InfoTexts({ keyItem, scale, showCopyFlag }: InfoTextsProps) {
  const roomFontPx = Math.max(7.2, 8.8 * scale);
  const blockFontPx = Math.max(5.8, 6.8 * scale);
  const floorFontPx = Math.max(5.6, 6.6 * scale);
  const deptFontPx = Math.max(5.5, 6.4 * scale);
  const subdeptFontPx = Math.max(5.3, 6.2 * scale);
  const copyFontPx = Math.max(5.2, 6.0 * scale);
  const gapPx = Math.max(0.6, 1.0 * scale);

  const roomName = (keyItem.room_name || keyItem.identifier_code || "").trim();
  const blockName = (keyItem.block_name || "").trim();
  const floorName = (keyItem.floor_name || "").trim();
  const departmentName = (
    keyItem.department_name ||
    keyItem.sector_name ||
    ""
  ).trim();
  const subdepartmentName = (
    keyItem.subdepartment_name ||
    keyItem.subsector_name ||
    ""
  ).trim();

  return (
    <div
      className="key-label-texts min-w-0 flex-1 flex flex-col items-center justify-center text-center overflow-hidden"
      style={{
        gap: `${gapPx}px`,
        lineHeight: 1.05,
        writingMode: "horizontal-tb",
        color: "#0f172a",
      }}
    >
      {showCopyFlag && (
        <span
          className="key-label-copy font-sans font-black uppercase tracking-wider leading-none"
          style={{
            fontSize: `${copyFontPx}px`,
            fontWeight: 900,
            color: "#0f172a",
            border: "1.5px solid #0f172a",
            padding: `${Math.max(0.8, 1 * scale)}px ${Math.max(2.5, 3.5 * scale)}px`,
            borderRadius: "2px",
            marginBottom: `${Math.max(0.5, 0.8 * scale)}px`,
          }}
        >
          COPIA
        </span>
      )}
      <div
        className="key-label-room font-sans font-black wrap-break-word w-full"
        style={{ fontSize: `${roomFontPx}px`, color: "#0f172a" }}
      >
        {roomName}
      </div>
      {blockName && (
        <div
          className="key-label-block font-sans font-bold wrap-break-word w-full"
          style={{ fontSize: `${blockFontPx}px`, color: "#0f172a" }}
        >
          {blockName}
        </div>
      )}
      {floorName && (
        <div
          className="key-label-floor font-sans font-extrabold wrap-break-word w-full"
          style={{ fontSize: `${floorFontPx}px`, color: "#0f172a" }}
        >
          {floorName}
        </div>
      )}
      {departmentName && (
        <div
          className="key-label-department font-sans font-bold wrap-break-word w-full"
          style={{ fontSize: `${deptFontPx}px`, color: "#0f172a" }}
        >
          {departmentName}
        </div>
      )}
      {subdepartmentName && (
        <div
          className="key-label-subdepartment font-sans font-semibold wrap-break-word w-full"
          style={{ fontSize: `${subdeptFontPx}px`, color: "#334155" }}
        >
          {subdepartmentName}
        </div>
      )}
    </div>
  );
}

export function KeyLabelCard({
  keyItem,
  isCopy = false,
  className = "",
  style,
}: KeyLabelCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cardSize, setCardSize] = useState<{ width: number; height: number }>({
    width: 333,
    height: 87,
  });

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCardSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const widthRatio = cardSize.width / 333;
  const heightRatio = cardSize.height / 87;
  const scale = Math.max(0.8, Math.min(widthRatio, heightRatio, 2.2));

  const qrImageSrc = useMemo(() => {
    return (keyItem.qr_code || "").trim();
  }, [keyItem.qr_code]);

  const formattedNumber = formatKeyNumber(keyItem);
  const showCopyFlag = Boolean(isCopy || keyItem.has_copy);

  const halfWidthPct = "49.6%";
  const dividerWidthPx = Math.max(1.4, Math.round(1.8 * scale));
  const dividerHeightPct = "92%";
  const sidePaddingV = `${Math.max(1.5, 2.2 * scale)}px`;
  const sidePaddingH = `${Math.max(2.5, 4 * scale)}px`;
  const innerGapPx = Math.max(2.5, 4 * scale);
  const verticalSlotWidthPx = Math.max(11, 13 * scale);
  const verticalFontPx = Math.max(8.2, 9.8 * scale);
  const qrSizePx = Math.max(44, Math.min(cardSize.height * 0.7, 60 * scale));

  return (
    <div
      ref={cardRef}
      className={`key-label-sheet flex items-stretch select-none ${className}`}
      style={{
        width: "88mm",
        height: "23mm",
        aspectRatio: "88 / 23",
        backgroundColor: "#ffffff",
        color: "#0f172a",
        border: "1px dashed #475569",
        borderRadius: "0px",
        writingMode: "horizontal-tb",
        boxSizing: "border-box",
        ...style,
      }}
    >
      {/* METADE ESQUERDA: Nº vertical -> Textos -> QR Code */}
      <div
        className="key-label-half flex items-center justify-between h-full shrink-0 min-w-0 overflow-hidden"
        style={{
          width: halfWidthPct,
          padding: `${sidePaddingV} ${sidePaddingH}`,
          gap: `${innerGapPx}px`,
          writingMode: "horizontal-tb",
          boxSizing: "border-box",
        }}
      >
        <div
          className="key-label-number-slot flex items-center justify-center shrink-0 h-full"
          style={{ width: `${verticalSlotWidthPx}px` }}
        >
          <span
            className="key-label-number font-sans font-black leading-none tracking-tight whitespace-nowrap"
            style={{
              fontSize: `${verticalFontPx}px`,
              color: "#0f172a",
              writingMode: "vertical-rl",
              transform: "rotate(180deg)",
            }}
          >
            {formattedNumber}
          </span>
        </div>

        <InfoTexts keyItem={keyItem} scale={scale} showCopyFlag={showCopyFlag} />

        <div
          className="key-label-qr shrink-0 flex items-center justify-center"
          style={{
            width: `${qrSizePx}px`,
            height: `${qrSizePx}px`,
            backgroundColor: "#ffffff",
            boxSizing: "border-box",
          }}
        >
          <QrCodeImage
            src={qrImageSrc}
            altText={`QR Code ${keyItem.identifier_code}`}
          />
        </div>
      </div>

      {/* Linha divisória tracejada central na dobra */}
      <div
        className="key-label-divider shrink-0 self-center"
        style={{
          width: 0,
          borderLeft: `${dividerWidthPx}px dashed #0f172a`,
          height: dividerHeightPct,
          backgroundColor: "transparent",
        }}
      />

      {/* METADE DIREITA: QR Code -> Textos -> Nº vertical */}
      <div
        className="key-label-half flex items-center justify-between h-full shrink-0 min-w-0 overflow-hidden"
        style={{
          width: halfWidthPct,
          padding: `${sidePaddingV} ${sidePaddingH}`,
          gap: `${innerGapPx}px`,
          writingMode: "horizontal-tb",
          boxSizing: "border-box",
        }}
      >
        <div
          className="key-label-qr shrink-0 flex items-center justify-center"
          style={{
            width: `${qrSizePx}px`,
            height: `${qrSizePx}px`,
            backgroundColor: "#ffffff",
            boxSizing: "border-box",
          }}
        >
          <QrCodeImage
            src={qrImageSrc}
            altText={`QR Code ${keyItem.identifier_code}`}
          />
        </div>

        <InfoTexts keyItem={keyItem} scale={scale} showCopyFlag={showCopyFlag} />

        <div
          className="key-label-number-slot flex items-center justify-center shrink-0 h-full"
          style={{ width: `${verticalSlotWidthPx}px` }}
        >
          <span
            className="key-label-number font-sans font-black leading-none tracking-tight whitespace-nowrap"
            style={{
              fontSize: `${verticalFontPx}px`,
              color: "#0f172a",
              writingMode: "vertical-rl",
              transform: "rotate(180deg)",
            }}
          >
            {formattedNumber}
          </span>
        </div>
      </div>
    </div>
  );
}