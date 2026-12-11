import { PaginationMeta, StatusOption } from "./shared";

export type UserStatusOption = StatusOption;
export type { PaginationMeta };
export type UserType = "system_user" | "requester";
export type SystemUserRole = "operator" | "admin";

// ==========================================
// 1. Entidades de Apoio (Sub-recursos)
// ==========================================

export interface RequesterProfile {
  job_public_id?: string | null;
  job_name?: string | null;
  job_title?: string | null;
  department_public_id?: string | null;
  department_name?: string | null;
  document_number?: string | null;
  phone?: string | null;
  created_at?: string | null;
}

export interface SystemUserProfile {
  email: string;
  role: SystemUserRole;
  last_login?: string | null;
  created_at?: string | null;
}

// ==========================================
// 2. Modelos Particionados de Usuário (DTOs)
// ==========================================

/** Item enxuto retornado na listagem paginada da tabela (UserTableItemResponse) */
export interface UserTableItem {
  public_id: string;
  registration_number?: string | null;
  name: string;
  user_type: UserType;
  status_name?: string | null;
  job_name?: string | null;
  department_name?: string | null;
  document_number?: string | null;
  phone?: string | null;
  email?: string | null;
  role?: SystemUserRole | string | null;
}

/** Resposta do endpoint GET /users/{public_id}/qrcode (UserQrCodeData) */
export interface UserQrCodeItem {
  public_id: string;
  registration_number?: string | null;
  name: string;
  job_name?: string | null;
  department_name?: string | null;
  qr_code?: string | null;
}

/** Resposta do endpoint GET /users/{public_id}/only (UserOnlyData) */
export interface UserOnlyItem {
  public_id: string;
  registration_number?: string | null;
  name: string;
  user_type: UserType;
  status_public_id?: string | null;
  job_public_id?: string | null;
  department_public_id?: string | null;
  document_number?: string | null;
  phone?: string | null;
  email?: string | null;
  role?: SystemUserRole | string | null;
}

/** Item completo (GET /users/{public_id}, POST /users, PATCH /users/{public_id}) */
export interface UserItem {
  public_id: string;
  registration_number?: string | null;
  qr_code?: string | null;
  name: string;
  user_type: UserType;
  status_public_id?: string | null;
  status_name?: string | null;
  job_public_id?: string | null;
  job_name?: string | null;
  job_title?: string | null;
  department_public_id?: string | null;
  department_name?: string | null;
  document_number?: string | null;
  phone?: string | null;
  email?: string | null;
  role?: SystemUserRole | string | null;
  last_login?: string | null;
  requester?: RequesterProfile | null;
  system_user?: SystemUserProfile | null;
  created_at?: string | null;
}

/** Tipo unificado para o colaborador selecionado nos modais (tabela + detalhe parcial) */
export type SelectedUserItem = UserTableItem &
  Partial<Omit<UserItem, keyof UserTableItem>>;

// ==========================================
// 3. Estatísticas / KPIs (GET /users/stats)
// ==========================================

export interface UserStats {
  total_registered: number;
  with_active_keys: number;
  without_pending_keys: number;
  active_departments: number;
}

// ==========================================
// 4. Estado e Erros do Formulário (UI)
// ==========================================

export interface UserFormData {
  registration_number: string;
  name: string;
  user_type: UserType;
  status_public_id: string;
  // Campos de requester
  job_public_id: string;
  department_public_id: string;
  document_number: string;
  phone: string;
  // Campos de system_user
  email: string;
  password?: string;
  role: SystemUserRole;
}

export interface UserFormErrors {
  registration_number?: string;
  name?: string;
  user_type?: string;
  email?: string;
  password?: string;
  job_public_id?: string;
  department_public_id?: string;
  phone?: string;
}

// ==========================================
// 5. Filtros da Barra de Busca e Ordenação
// ==========================================

export interface UserFilterState {
  search?: string;
  registration_number?: string;
  name?: string;
  user_type?: UserType;
  department_public_id?: string;
  job_public_id?: string;
  status_public_id?: string;
  status?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
}

// ==========================================
// 6. Parâmetros de Requisição HTTP (API)
// ==========================================

export interface UserListParams {
  page?: number;
  page_size?: number;
  search?: string;
  user_type?: string;
  department_public_id?: string;
  job_public_id?: string;
  sync_sso?: boolean;
}

export interface FetchUsersParams extends UserFilterState {
  page?: number;
  page_size?: number;
}

// ==========================================
// 7. Payloads de Criação e Atualização (Inbound)
// ==========================================

export interface CreateRequesterInput {
  registration_number?: string | null;
  name: string;
  user_type?: UserType;
  department_public_id?: string | null;
  job_public_id?: string | null;
  document_number?: string | null;
  phone?: string | null;
  email?: string;
  role?: SystemUserRole;
}

export type UpdateUserInput = Partial<CreateRequesterInput> & {
  status_public_id?: string | null;
};

export interface UserCreatePayload {
  registration_number?: string | null;
  name: string;
  user_type: UserType;
  status_public_id?: string | null;
  requester?: {
    job_public_id?: string | null;
    department_public_id?: string | null;
    document_number?: string | null;
    phone?: string | null;
  };
  system_user?: {
    email: string;
    password?: string;
    role?: SystemUserRole;
  };
}

export interface UserUpdatePayload {
  registration_number?: string | null;
  name?: string;
  status_public_id?: string | null;
  requester?: {
    job_public_id?: string | null;
    department_public_id?: string | null;
    document_number?: string | null;
    phone?: string | null;
  };
  system_user?: {
    email?: string;
    password?: string;
    role?: SystemUserRole;
  };
}

// ==========================================
// 8. Retorno Paginado (Outbound)
// ==========================================

export interface UserPaginatedData {
  items: UserTableItem[];
  pagination: PaginationMeta;
}

export type UserPaginatedResponse = UserPaginatedData;

// ==========================================
// 9. Estado do Slice (Redux)
// ==========================================

export interface UserState {
  users: UserTableItem[];
  paginatedUsers: UserTableItem[];
  selectedUser: SelectedUserItem | null;
  pagination: PaginationMeta;
  filters: UserFilterState;
  page: number;
  pageSize: number;
  isLoading: boolean;
  loadingDetail: boolean;
  loadingQrCode: boolean;
  error: string | null;
}