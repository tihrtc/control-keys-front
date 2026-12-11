// ==========================================
// ENVELOPES BASE DE REQUISIÇÃO E RESPOSTA
// ==========================================

/**
 * Envelope para requisições enviadas ao backend FastAPI
 */
export interface APIRequest<T> {
  data: T;
}

/**
 * Envelope padrão para respostas de sucesso do backend FastAPI
 */
export interface APIResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

/**
 * Alias de compatibilidade com outros módulos do projeto
 */
export type ApiResponse<T> = APIResponse<T>;

/**
 * Envelope para respostas de erro padronizadas do backend
 */
export interface APIErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[]> | null;
}