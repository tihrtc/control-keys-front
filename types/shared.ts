import React from "react";

// ============================================================================
// 1. METADADOS E PAGINAÇÃO GENÉRICA
// ============================================================================

/**
 * Metadados padrão de paginação retornados pela API FastAPI
 */
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_records?: number;
  total_items?: number;
  total_pages: number;
  has_next?: boolean;
  has_previous?: boolean;
}

/**
 * Alias de compatibilidade para PaginationMeta
 */
export type PaginationMetaData = PaginationMeta;

/**
 * Wrapper padrão de resposta da API FastAPI
 */
export interface APIResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

/**
 * Wrapper de resposta paginada genérica para qualquer entidade
 */
export interface PaginatedResponse<T> {
  items?: T[];
  data?: T[];
  pagination?: PaginationMeta;
  page?: number;
  page_size?: number;
  total_records?: number;
  total_items?: number;
  total_pages?: number;
}

// ============================================================================
// 2. STATUS E LOOKUPS UNIFICADOS (/api/v1/common)
// ============================================================================

/**
 * Opção de Status genérica compartilhada por domínios (GENERAL, COUNTER, SERVICE_TYPE)
 */
export interface StatusOption {
  public_id: string;
  domain?: string;
  code: string;
  name: string;
  description?: string | null;
}

/**
 * Opção de Período de Atendimento unificada
 */
export interface ServicePeriodOption {
  public_id: string;
  name: string;
  start_time?: string;
  end_time?: string;
}

/**
 * Opção de Tipo de Serviço unificada para selects e filtros
 */
export interface ServiceTypeOption {
  public_id: string;
  code?: string | null;
  name: string;
  description?: string | null;
}

// ============================================================================
// 3. SELETORES DE UI E TABELAS / DATAGRIDS
// ============================================================================

/**
 * Formato padrão esperado pelos componentes de Select (<Select/>, <CustomSelect/>)
 */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/**
 * Direção de ordenação das colunas de tabelas
 */
export type SortDirection = "asc" | "desc";

/**
 * Definição estrutural de colunas para Datagrids / Tabelas customizadas
 */
export interface Column<T> {
  header: string;
  accessorKey?: keyof T;
  /** Identificador da coluna para ordenação na API ou localmente */
  sortKey?: string;
  sortable?: boolean;
  /** Permite customizar a renderização da célula (ex: badges, botões, ícones, Tooltip) */
  cell?: (item: T) => React.ReactNode;
  align?: "left" | "center" | "right";
  className?: string;
  width?: string;
}

// ============================================================================
// 4. ESTRUTURAS AUDITÁVEIS E CAMPOS DE DATA REPETIDOS
// ============================================================================

/**
 * Campos padrão de auditoria presentes em tabelas e entidades do banco de dados
 */
export interface BaseAuditableEntity {
  public_id: string;
  created_at?: string | null;
  updated_at?: string | null;
  deleted_at?: string | null;
}