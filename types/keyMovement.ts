import { PaginationMeta, StatusOption } from "@/types/shared";

export type KeyMovementStatusOption = StatusOption;
export type { PaginationMeta };

// ==========================================
// 1. Entidades de Apoio (Sub-recursos)
// ==========================================

export interface MovementKeySummary {
  public_id: string;
  identifier_code: string;
  room_name: string;
  block_name?: string | null;
  floor_name?: string | null;
  department_name?: string | null;
}

export interface MovementUserSummary {
  public_id: string;
  registration_number: string;
  name: string;
  phone?: string | null;
  department_name?: string | null;
}

// ==========================================
// 2. Entidade Principal (KeyMovement)
// ==========================================

export interface KeyMovementItem {
  public_id: string;
  key_public_id: string;
  key?: MovementKeySummary | null;
  checkout_time: string;
  requester_user_public_id: string;
  requester_user?: MovementUserSummary | null;
  operator_user_public_id: string;
  operator_user?: MovementUserSummary | null;
  checkin_time?: string | null;
  return_user_public_id?: string | null;
  return_user?: MovementUserSummary | null;
  return_operator_user_public_id?: string | null;
  return_operator_user?: MovementUserSummary | null;
  status_public_id?: string | null;
  status_code?: string | null;
  status_name?: string | null;
  status_color?: string | null;
  notes?: string | null;
}

// ==========================================
// 3. Quadro de Chaves (Picked / Most Picked)
// ==========================================

export interface BoardActiveMovementSummary {
  public_id: string;
  checkout_time: string;
  requester_public_id: string;
  requester_name: string;
  requester_registration_number: string;
  requester_phone?: string | null;
}

export interface BoardKeyItem {
  public_id: string;
  identifier_code: string;
  key_number?: string | null;
  room_name: string;
  has_copy: boolean;
  block_public_id?: string | null;
  block_name?: string | null;
  floor_public_id?: string | null;
  floor_name?: string | null;
  department_public_id?: string | null;
  department_name?: string | null;
  status_public_id?: string | null;
  status_code?: string | null;
  status_name?: string | null;
  status_color?: string | null;
  notes?: string | null;
  pickup_count: number;
  is_currently_picked: boolean;
  is_most_picked: boolean;
  active_movement?: BoardActiveMovementSummary | null;
}

export interface KeyBoardOverviewData {
  currently_picked_keys: BoardKeyItem[];
  most_picked_keys: BoardKeyItem[];
  keys: BoardKeyItem[];
}

export interface KeyBoardParams {
  search?: string;
  status_filter?: "ALL" | "available" | "checked_out" | string;
  top_limit?: number;
}

// ==========================================
// 4. Estado e Erros do Formulário (UI)
// ==========================================

export interface KeyCheckoutFormData {
  key_public_id: string;
  key_public_ids?: string[];
  requester_user_public_id: string;
  notes: string;
}

export interface KeyCheckinFormData {
  key_public_id: string;
  key_public_ids?: string[];
  return_user_public_id: string;
  notes: string;
}

export interface KeyMovementFormErrors {
  key_public_id?: string;
  requester_user_public_id?: string;
  return_user_public_id?: string;
  notes?: string;
}

// ==========================================
// 5. Filtros da Barra de Busca e Ordenação
// ==========================================

export interface KeyMovementFilterState {
  search?: string;
  key_public_id?: string;
  requester_user_public_id?: string;
  operator_user_public_id?: string;
  return_user_public_id?: string;
  status_public_id?: string;
  status_code?: string;
  status?: string;
  checkout_time_start?: string;
  checkout_time_end?: string;
  checkin_time_start?: string;
  checkin_time_end?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
}

// ==========================================
// 6. Parâmetros de Requisição HTTP (API)
// ==========================================

export interface KeyMovementListParams {
  page?: number;
  page_size?: number;
}

export interface FetchKeyMovementsParams
  extends KeyMovementFilterState,
    KeyMovementListParams {}

// ==========================================
// 7. Payloads de Criação e Atualização (Inbound)
// ==========================================

export interface KeyCheckoutPayload {
  key_public_id?: string;
  key_public_ids?: string[];
  requester_user_public_id: string;
  notes?: string | null;
}

export interface KeyCheckinPayload {
  key_public_id?: string;
  key_public_ids?: string[];
  return_user_public_id: string;
  notes?: string | null;
}

export type KeyCheckoutCreatePayload = KeyCheckoutPayload;
export type KeyCheckinUpdatePayload = KeyCheckinPayload;

// ==========================================
// 8. Retorno Paginado e Listagem (Outbound)
// ==========================================

export interface KeyMovementPaginatedData {
  items: KeyMovementItem[];
  pagination: PaginationMeta;
}

export interface KeyMovementMeta {
  total: number;
  open_movements: number;
  closed_movements: number;
  overdue_movements: number;
}

export interface KeyMovementListPayload {
  movements: KeyMovementItem[];
  meta: KeyMovementMeta;
}