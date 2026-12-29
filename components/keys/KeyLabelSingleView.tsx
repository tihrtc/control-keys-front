"use client";

import React, { useMemo } from "react";
import { KeyItem } from "@/types/key";

export type KeyLabelSingleItem = KeyItem & {
  department_name?: string | null;
  subdepartment_name?: string | null;
  sector_name?: string | null;
  subsector_name?: string | null;
};

export interface KeyLabelSingleViewProps {
  keyItem: KeyLabelSingleItem;
  faepaLogoSrc?: string;
  /** Força a exibição da flag de COPIA na etiqueta */
  isCopy?: boolean;
  className?: string;
}

function formatKeyNumber(keyItem: KeyItem): string {
  const raw = (keyItem.key_number || "").trim();
  if (!raw) return keyItem.identifier_code;
  const digitsOnly = raw.replace(/\D+/g, "");
  if (digitsOnly) {
    return `Nº ${digitsOnly.padStart(3, "0")}`;
  }
  return `Nº ${raw.toUpperCase()}`;
}

function QrCodeBox({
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

  return (
    <div className="w-12 h-12 shrink-0 flex items-center justify-center bg-white p-0.5">
      {isImageSrc ? (
        <img
          src={src}
          alt={altText}
          className="w-full h-full object-contain block bg-white"
        />
      ) : (
        <div className="w-full h-full bg-white" />
      )}
    </div>
  );
}

function LabelTextBlock({
  keyItem,
  showCopyFlag,
}: {
  keyItem: KeyLabelSingleItem;
  showCopyFlag: boolean;
}) {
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
    <div className="min-w-0 flex-1 flex flex-col items-center justify-center text-center leading-tight text-slate-950 gap-0.5">
      {showCopyFlag && (
        <span
          className="font-sans font-black uppercase tracking-wider leading-none text-[10px] text-slate-950 border-[1.5px] border-slate-950 rounded-xs px-1.5 py-0.5 mb-0.5"
          style={{ fontWeight: 900 }}
        >
          COPIA
        </span>
      )}
      <div className="font-sans font-extrabold text-sm wrap-break-word w-full">
        {keyItem.room_name}
      </div>
      <div className="font-sans font-semibold text-xs wrap-break-word w-full">
        {keyItem.block_name || "Bloco não inf."}
      </div>
      <div className="font-sans font-bold text-xs wrap-break-word w-full">
        {keyItem.floor_name || "Geral / Único"}
      </div>
      {departmentName && (
        <div className="font-sans font-bold text-[11px] wrap-break-word w-full">
          {departmentName}
        </div>
      )}
      {subdepartmentName && (
        <div className="font-sans font-medium text-[11px] text-slate-700 wrap-break-word w-full">
          {subdepartmentName}
        </div>
      )}
    </div>
  );
}

export function KeyLabelSingleView({
  keyItem,
  isCopy = false,
  className = "",
}: KeyLabelSingleViewProps) {
  const formattedNumber = formatKeyNumber(keyItem);
  const showCopyFlag = Boolean(isCopy || keyItem.has_copy);
  const qrImageSrc = useMemo(
    () => (keyItem.qr_code || "").trim(),
    [keyItem.qr_code]
  );

  return (
    <div
      className={`key-label-single flex items-stretch w-full bg-white text-slate-950 border border-slate-200 overflow-hidden select-none ${className}`}
      style={{ boxShadow: "none" }}
    >
      {/* LADO ESQUERDO: Nº vertical -> Textos -> QR Code */}
      <div className="w-[49.5%] shrink-0 flex items-center justify-between px-3 py-3 gap-2 min-w-0 bg-white">
        <div className="w-5 shrink-0 flex items-center justify-center">
          <span
            className="font-sans font-black text-xs leading-none tracking-tight whitespace-nowrap text-slate-950"
            style={{
              writingMode: "vertical-rl",
              transform: "rotate(180deg)",
            }}
          >
            {formattedNumber}
          </span>
        </div>

        <LabelTextBlock keyItem={keyItem} showCopyFlag={showCopyFlag} />

        <QrCodeBox
          src={qrImageSrc}
          altText={`QR Code ${keyItem.identifier_code}`}
        />
      </div>

      {/* DIVISÓRIA CENTRAL */}
      <div className="w-0.5 shrink-0 bg-slate-950 self-stretch" />

      {/* LADO DIREITO: QR Code -> Textos -> Nº vertical */}
      <div className="w-[49.5%] shrink-0 flex items-center justify-between px-3 py-3 gap-2 min-w-0 bg-white">
        <QrCodeBox
          src={qrImageSrc}
          altText={`QR Code ${keyItem.identifier_code}`}
        />

        <LabelTextBlock keyItem={keyItem} showCopyFlag={showCopyFlag} />

        <div className="w-5 shrink-0 flex items-center justify-center">
          <span
            className="font-sans font-black text-xs leading-none tracking-tight whitespace-nowrap text-slate-950"
            style={{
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