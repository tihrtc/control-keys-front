import { SortDirection } from "@/types/shared";

export type KeyStatusCode =
  | "AVAILABLE"
  | "IN_USE"
  | "CHECKED_OUT"
  | "OVERDUE"
  | "MAINTENANCE"
  | "LOST"
  | (string & {});

export type KeyStatusName =
  | "available"
  | "checked_out"
  | "overdue"
  | "maintenance"
  | (string & {});

export interface ActiveKeyMovement {
  public_id: string;
  checkout_time: string;
  requester_public_id: string;
  requester_name: string;
  requester_registration_number: string;
  requester_phone?: string | null;
}

/** Item enxuto retornado na listagem paginada da tabela (KeyTableItemResponse) */
export interface KeyTableItem {
  public_id: string;
  identifier_code: string;
  key_number?: string | null;
  room_name: string;
  notes?: string | null;
  has_copy: boolean;
  department_name?: string | null;
  subdepartment_public_id?: string | null;
  subdepartment_name?: string | null;
  block_name?: string | null;
  floor_name?: string | null;
  status_code?: KeyStatusCode | null;
  status_name?: KeyStatusName | null;
  status_color?: string | null;
}

/** Resposta do endpoint GET /keys/{public_id}/qrcode e POST /keys/qrcodes/batch (KeyQrCodeData) */
export interface KeyQrCodeItem {
  public_id: string;
  identifier_code: string;
  key_number?: string | null;
  room_name: string;
  block_name?: string | null;
  floor_name?: string | null;
  qr_code?: string | null;
}

/** Payload de entrada para busca em lote de QR Codes (KeyBatchQrCodePayload) */
export interface KeyBatchQrCodePayload {
  key_public_ids: string[];
}

/** Resposta do endpoint GET /keys/{public_id}/only (KeyOnlyData) */
export interface KeyOnlyItem {
  public_id: string;
  identifier_code: string;
  key_number?: string | null;
  room_name: string;
  has_copy: boolean;
  notes?: string | null;
  department_public_id?: string | null;
  subdepartment_public_id?: string | null;
  block_public_id?: string | null;
  floor_public_id?: string | null;
  status_public_id?: string | null;
}

/** Item completo (GET /keys/{public_id}, POST /keys, PATCH /keys/{public_id}) */
export interface KeyItem {
  public_id: string;
  identifier_code: string;
  qr_code?: string | null; // Base64 (data:image/png;base64,...)
  key_number?: string | null;
  room_name: string;
  has_copy: boolean;
  department_public_id?: string | null;
  department_name?: string | null;
  subdepartment_public_id?: string | null;
  subdepartment_name?: string | null;
  block_public_id?: string | null;
  block_name?: string | null;
  floor_public_id?: string | null;
  floor_name?: string | null;
  status_public_id?: string | null;
  status_code?: KeyStatusCode | null;
  status_name?: KeyStatusName | null;
  status_color?: string | null;
  notes?: string | null;
  active_movement?: ActiveKeyMovement | null;
  created_at?: string | null;
  updated_at?: string | null;
}

/** Tipo unificado para o item selecionado nos modais (tabela + detalhe parcial) */
export type SelectedKeyItem = KeyTableItem &
  Partial<Omit<KeyItem, keyof KeyTableItem>>;

export interface KeyStats {
  total: number;
  available: number;
  checked_out: number;
  maintenance: number;
}

export interface KeyListParams {
  search?: string;
  identifier_code?: string;
  key_number?: string;
  room_name?: string;
  has_copy?: boolean;
  department_public_id?: string;
  subdepartment_public_id?: string;
  block_public_id?: string;
  floor_public_id?: string;
  status_public_id?: string;
  created_at?: string;
  created_at_end?: string;
  all?: boolean;
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: SortDirection;
}

export interface PaginatedKeysData {
  items: KeyTableItem[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface CreateKeyPayload {
  identifier_code: string;
  qr_code?: string | null;
  key_number?: string | null;
  room_name: string;
  has_copy: boolean;
  department_public_id?: string | null;
  subdepartment_public_id?: string | null;
  block_public_id?: string | null;
  floor_public_id?: string | null;
  status_public_id?: string | null;
  notes?: string | null;
}

export interface UpdateKeyPayload {
  identifier_code?: string;
  qr_code?: string | null;
  key_number?: string | null;
  room_name?: string;
  has_copy?: boolean;
  department_public_id?: string | null;
  subdepartment_public_id?: string | null;
  block_public_id?: string | null;
  floor_public_id?: string | null;
  status_public_id?: string | null;
  notes?: string | null;
}

export interface KeyFormData {
  identifier_code: string;
  key_number: string;
  room_name: string;
  has_copy: boolean;
  block_id: string;
  floor_id: string;
  department_id: string;
  subdepartment_id: string;
  status_id: string;
  notes: string;
}

export interface KeyFormErrors {
  identifier_code?: string;
  room_name?: string;
}

export interface KeyState {
  keys: KeyTableItem[];
  selectedKey: SelectedKeyItem | null;
  stats: KeyStats;
  loadingStats: boolean;
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  loading: boolean;
  loadingDetail: boolean;
  loadingQrCode: boolean;
  submitting: boolean;
  error: string | null;
  successMessage: string | null;
}

export type KeySearchAllParams = Omit<KeyListParams, "page" | "page_size"> & {
  all?: boolean;
  page?: number;
  page_size?: number;
};

export interface BackendPaginatedKeysResponse {
  items: KeyTableItem[];
  pagination?: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
  page?: number;
  page_size?: number;
  total_items?: number;
  total_pages?: number;
}