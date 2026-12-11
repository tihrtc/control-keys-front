// src/utils/format.ts

function parseDateSafe(value?: string | Date | null): Date | null {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const trimmed = String(value).trim();
  if (!trimmed) return null;

  // Garante compatibilidade caso a string venha com espaço no lugar do "T" (ex: "2026-12-03 11:15:03")
  const normalized =
    trimmed.includes(" ") && !trimmed.includes("T")
      ? trimmed.replace(" ", "T")
      : trimmed;

  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Remove qualquer caractere que não seja dígito numérico.
 */
export function onlyDigits(value?: string | number | null): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\D/g, "");
}

/**
 * Verifica se o texto parece ser um CPF ainda incompleto (apenas números/pontuação de CPF com menos de 11 dígitos).
 */
export function isIncompleteCpf(value?: string | number | null): boolean {
  const raw = String(value ?? "").trim();
  if (!raw) return false;
  const isNumericInput = /^[\d.\-]+$/.test(raw);
  const digits = onlyDigits(raw);
  return isNumericInput && digits.length > 0 && digits.length < 11;
}

/**
 * Verifica se um CPF possui os 11 dígitos e dígitos verificadores válidos.
 */
export function isValidCpf(value?: string | number | null): boolean {
  const digits = onlyDigits(value);
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(digits[i]) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) {
    sum += Number(digits[i]) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  return remainder === Number(digits[10]);
}

/**
 * Formata CPF no padrão brasileiro: "000.000.000-00"
 */
export function formatCpf(
  value?: string | number | null,
  fallback = ""
): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (!digits) return fallback;

  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(
    6,
    9
  )}-${digits.slice(9)}`;
}

/**
 * Formata data e hora no padrão brasileiro: "03/12/2026 às 11:15" (ou com segundos se includeSeconds = true)
 */
export function formatDateTime(
  value?: string | Date | null,
  options?: { includeSeconds?: boolean; separator?: string; fallback?: string }
): string {
  const {
    includeSeconds = false,
    separator = " às ",
    fallback = "—",
  } = options ?? {};

  const date = parseDateSafe(value);
  if (!date) return fallback;

  const datePart = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);

  const timePart = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    ...(includeSeconds ? { second: "2-digit" } : {}),
  }).format(date);

  return `${datePart}${separator}${timePart}`;
}

/**
 * Formata apenas a data: "03/12/2026"
 */
export function formatDate(
  value?: string | Date | null,
  fallback = "—"
): string {
  const date = parseDateSafe(value);
  if (!date) return fallback;

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

/**
 * Formata apenas o horário: "11:15" (ou "11:15:03")
 */
export function formatTime(
  value?: string | Date | null,
  includeSeconds = false,
  fallback = "—"
): string {
  const date = parseDateSafe(value);
  if (!date) return fallback;

  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    ...(includeSeconds ? { second: "2-digit" } : {}),
  }).format(date);
}

/**
 * Formata de forma amigável para listagens recentes:
 * - Hoje: "Hoje às 11:15"
 * - Ontem: "Ontem às 11:15"
 * - Demais datas: "03/12/2026 às 11:15"
 */
export function formatRelativeDateTime(
  value?: string | Date | null,
  fallback = "—"
): string {
  const date = parseDateSafe(value);
  if (!date) return fallback;

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const startOfTarget = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

  const diffDays = Math.round(
    (startOfToday.getTime() - startOfTarget.getTime()) / (1000 * 60 * 60 * 24)
  );

  const timePart = formatTime(date);

  if (diffDays === 0) return `Hoje às ${timePart}`;
  if (diffDays === 1) return `Ontem às ${timePart}`;

  return formatDateTime(date);
}