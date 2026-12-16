import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  CreateKeyPayload,
  KeyItem,
  KeyListParams,
  KeyOnlyItem,
  KeyQrCodeItem,
  KeyState,
  KeyStats,
  KeyTableItem,
  PaginatedKeysData,
  UpdateKeyPayload,
} from "@/types/key";

interface ExtendedKeyState extends KeyState {
  fetchRequestId?: number;
  batchQrCodeItems: KeyQrCodeItem[];
  loadingBatchQrCode: boolean;
}

const initialState: ExtendedKeyState = {
  keys: [],
  selectedKey: null,
  stats: {
    total: 0,
    available: 0,
    checked_out: 0,
    maintenance: 0,
  },
  loadingStats: false,
  page: 1,
  pageSize: 20,
  totalItems: 0,
  totalPages: 1,
  loading: false,
  loadingDetail: false,
  loadingQrCode: false,
  loadingBatchQrCode: false,
  batchQrCodeItems: [],
  submitting: false,
  error: null,
  successMessage: null,
  fetchRequestId: 0,
};

function toSafeNumber(value: unknown, fallback: number, min = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < min) {
    return fallback;
  }
  return num;
}

function toTableItem(item: KeyItem | KeyTableItem): KeyTableItem {
  return {
    public_id: item.public_id,
    identifier_code: item.identifier_code,
    key_number: item.key_number ?? null,
    room_name: item.room_name,
    notes: item.notes ?? null,
    has_copy: Boolean(item.has_copy),
    department_name: item.department_name ?? null,
    subdepartment_public_id: item.subdepartment_public_id ?? null,
    subdepartment_name: item.subdepartment_name ?? null,
    block_name: item.block_name ?? null,
    floor_name: item.floor_name ?? null,
    status_code: item.status_code ?? null,
    status_name: item.status_name ?? null,
    status_color: item.status_color ?? null,
  };
}

const keySlice = createSlice({
  name: "keys",
  initialState,
  reducers: {
    // Estatísticas agregadas (/keys/stats)
    fetchKeyStatsRequest(state) {
      state.loadingStats = true;
    },
    fetchKeyStatsSuccess(state, action: PayloadAction<KeyStats>) {
      state.loadingStats = false;
      state.stats = {
        total: toSafeNumber(action.payload?.total, 0, 0),
        available: toSafeNumber(action.payload?.available, 0, 0),
        checked_out: toSafeNumber(action.payload?.checked_out, 0, 0),
        maintenance: toSafeNumber(action.payload?.maintenance, 0, 0),
      };
    },
    fetchKeyStatsFailure(state) {
      state.loadingStats = false;
    },

    // Listagem / Busca paginada ou completa (/keys/search)
    fetchKeysRequest(state, _action: PayloadAction<KeyListParams | undefined>) {
      state.fetchRequestId = (state.fetchRequestId ?? 0) + 1;
      state.loading = true;
      state.error = null;
    },
    fetchKeysSuccess(state, action: PayloadAction<PaginatedKeysData>) {
      const payload = action.payload;
      const items = Array.isArray(payload?.items) ? payload.items : [];
      const pageSize = toSafeNumber(payload?.page_size, state.pageSize || 20, 1);
      const totalItems = toSafeNumber(payload?.total_items, items.length, 0);
      const computedTotalPages = Math.max(1, Math.ceil(totalItems / pageSize));

      state.loading = false;
      state.keys = items;
      state.page = toSafeNumber(payload?.page, 1, 1);
      state.pageSize = pageSize;
      state.totalItems = totalItems;
      state.totalPages = toSafeNumber(payload?.total_pages, computedTotalPages, 1);
      state.error = null;
    },
    fetchKeysFailure(state, action: PayloadAction<string>) {
      state.loading = false;
      state.error = action.payload;
    },

    // Busca unitária completa (/keys/{public_id})
    fetchKeyByIdRequest(state, _action: PayloadAction<string>) {
      state.loadingDetail = true;
      state.error = null;
    },
    fetchKeyByIdSuccess(state, action: PayloadAction<KeyItem>) {
      state.loadingDetail = false;
      state.selectedKey = action.payload;
      state.keys = state.keys.map((k) =>
        k.public_id === action.payload.public_id ? toTableItem(action.payload) : k
      );
      state.error = null;
    },
    fetchKeyByIdFailure(state, action: PayloadAction<string>) {
      state.loadingDetail = false;
      state.error = action.payload;
    },

    // Busca leve do QR Code e etiqueta (/keys/{public_id}/qrcode)
    fetchKeyQrcodeRequest(state, _action: PayloadAction<string>) {
      state.loadingQrCode = true;
      state.error = null;
    },
    fetchKeyQrcodeSuccess(state, action: PayloadAction<KeyQrCodeItem>) {
      state.loadingQrCode = false;
      if (state.selectedKey?.public_id === action.payload.public_id) {
        state.selectedKey = {
          ...state.selectedKey,
          ...action.payload,
        };
      } else {
        state.selectedKey = {
          has_copy: false,
          ...action.payload,
        };
      }
      state.error = null;
    },
    fetchKeyQrcodeFailure(state, action: PayloadAction<string>) {
      state.loadingQrCode = false;
      state.error = action.payload;
    },

    // Busca em lote dos QR Codes e etiquetas (/keys/qrcodes/batch)
    fetchKeyQrcodesBatchRequest(state, _action: PayloadAction<string[]>) {
      state.loadingBatchQrCode = true;
      state.error = null;
    },
    fetchKeyQrcodesBatchSuccess(state, action: PayloadAction<KeyQrCodeItem[]>) {
      state.loadingBatchQrCode = false;
      state.batchQrCodeItems = Array.isArray(action.payload) ? action.payload : [];
      state.error = null;
    },
    fetchKeyQrcodesBatchFailure(state, action: PayloadAction<string>) {
      state.loadingBatchQrCode = false;
      state.error = action.payload;
    },
    clearBatchQrCodes(state) {
      state.batchQrCodeItems = [];
      state.loadingBatchQrCode = false;
    },

    // Busca leve para edição sem QR Code (/keys/{public_id}/only)
    fetchKeyOnlyRequest(state, _action: PayloadAction<string>) {
      state.loadingDetail = true;
      state.error = null;
    },
    fetchKeyOnlySuccess(state, action: PayloadAction<KeyOnlyItem>) {
      state.loadingDetail = false;
      if (state.selectedKey?.public_id === action.payload.public_id) {
        state.selectedKey = {
          ...state.selectedKey,
          ...action.payload,
        };
      } else {
        state.selectedKey = {
          ...action.payload,
        };
      }
      state.error = null;
    },
    fetchKeyOnlyFailure(state, action: PayloadAction<string>) {
      state.loadingDetail = false;
      state.error = action.payload;
    },

    // Cadastro
    createKeyRequest(state, _action: PayloadAction<CreateKeyPayload>) {
      state.submitting = true;
      state.error = null;
      state.successMessage = null;
    },
    createKeySuccess(state, action: PayloadAction<KeyItem>) {
      const pageSize = toSafeNumber(state.pageSize, 20, 1);
      const currentTotal = toSafeNumber(state.totalItems, state.keys.length, 0);
      const nextTotal = currentTotal + 1;

      state.submitting = false;

      if (toSafeNumber(state.page, 1, 1) === 1) {
        const withoutDuplicate = state.keys.filter(
          (k) => k.public_id !== action.payload.public_id
        );
        state.keys = [toTableItem(action.payload), ...withoutDuplicate].slice(
          0,
          pageSize
        );
      }

      state.totalItems = nextTotal;
      state.totalPages = Math.max(1, Math.ceil(nextTotal / pageSize));
      state.successMessage = "Chave cadastrada com sucesso.";
      state.error = null;
    },
    createKeyFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
      state.successMessage = null;
    },

    // Atualização
    updateKeyRequest(
      state,
      _action: PayloadAction<{ publicId: string; data: UpdateKeyPayload }>
    ) {
      state.submitting = true;
      state.error = null;
      state.successMessage = null;
    },
    updateKeySuccess(state, action: PayloadAction<KeyItem>) {
      state.submitting = false;
      state.keys = state.keys.map((k) =>
        k.public_id === action.payload.public_id ? toTableItem(action.payload) : k
      );
      if (state.selectedKey?.public_id === action.payload.public_id) {
        state.selectedKey = action.payload;
      }
      state.successMessage = "Chave atualizada com sucesso.";
      state.error = null;
    },
    updateKeyFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
      state.successMessage = null;
    },

    // Exclusão
    deleteKeyRequest(state, _action: PayloadAction<string>) {
      state.submitting = true;
      state.error = null;
      state.successMessage = null;
    },
    deleteKeySuccess(state, action: PayloadAction<string>) {
      const pageSize = toSafeNumber(state.pageSize, 20, 1);
      const currentTotal = toSafeNumber(state.totalItems, state.keys.length, 0);
      const nextTotal = Math.max(0, currentTotal - 1);

      state.submitting = false;
      state.keys = state.keys.filter((k) => k.public_id !== action.payload);
      state.totalItems = nextTotal;
      state.totalPages = Math.max(1, Math.ceil(nextTotal / pageSize));
      if (state.selectedKey?.public_id === action.payload) {
        state.selectedKey = null;
      }
      state.successMessage = "Chave removida com sucesso.";
      state.error = null;
    },
    deleteKeyFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
      state.successMessage = null;
    },

    // Utilitários de estado
    setSelectedKey(
      state,
      action: PayloadAction<(KeyTableItem & Partial<KeyItem>) | null>
    ) {
      state.selectedKey = action.payload;
    },
    clearKeyFeedback(state) {
      state.error = null;
      state.successMessage = null;
    },
  },
});

export const {
  fetchKeyStatsRequest,
  fetchKeyStatsSuccess,
  fetchKeyStatsFailure,
  fetchKeysRequest,
  fetchKeysSuccess,
  fetchKeysFailure,
  fetchKeyByIdRequest,
  fetchKeyByIdSuccess,
  fetchKeyByIdFailure,
  fetchKeyQrcodeRequest,
  fetchKeyQrcodeSuccess,
  fetchKeyQrcodeFailure,
  fetchKeyQrcodesBatchRequest,
  fetchKeyQrcodesBatchSuccess,
  fetchKeyQrcodesBatchFailure,
  clearBatchQrCodes,
  fetchKeyOnlyRequest,
  fetchKeyOnlySuccess,
  fetchKeyOnlyFailure,
  createKeyRequest,
  createKeySuccess,
  createKeyFailure,
  updateKeyRequest,
  updateKeySuccess,
  updateKeyFailure,
  deleteKeyRequest,
  deleteKeySuccess,
  deleteKeyFailure,
  setSelectedKey,
  clearKeyFeedback,
} = keySlice.actions;

export default keySlice.reducer;