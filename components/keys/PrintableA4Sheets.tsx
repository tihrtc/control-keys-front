"use client";

import React from "react";
import { SelectedKeyItem } from "@/types/key";
import { KeyLabelCard } from "./KeyLabelCard";

export interface PrintableA4SheetsProps {
  keys: SelectedKeyItem[];
  faepaLogoSrc?: string;
  orientation?: "landscape" | "portrait";
  /** Exibe a flag de COPIA nas etiquetas quando selecionado */
  isCopy?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

function chunkArray<T>(items: T[], size: number): T[][] {
  if (!Array.isArray(items) || items.length === 0) return [];
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    pages.push(items.slice(i, i + size));
  }
  return pages;
}

export function PrintableA4Sheets({
  keys,
  faepaLogoSrc,
  orientation = "portrait",
  isCopy = false,
  className = "",
  style,
}: PrintableA4SheetsProps) {
  // Retrato A4 (88mm x 23mm): 2 colunas x 10 linhas = 20 etiquetas/folha (idêntico à pré-visualização)
  // Paisagem A4 (88mm x 23mm): 3 colunas x 8 linhas = 24 etiquetas/folha
  const perPage = orientation === "landscape" ? 24 : 20;
  const pages = chunkArray(keys, perPage);

  return (
    <div
      className={`a4-print-root ${
        orientation === "landscape" ? "a4-landscape" : "a4-portrait"
      } ${className}`.trim()}
      style={style}
    >
      {pages.map((pageKeys, pageIndex) => (
        <section key={pageIndex} className="a4-sheet">
          <div className="a4-sheet-grid">
            {pageKeys.map((item) => (
              <KeyLabelCard
                key={item.public_id}
                keyItem={item}
                faepaLogoSrc={faepaLogoSrc}
                isCopy={isCopy}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}