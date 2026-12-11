import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  BoardKeyItem,
  KeyBoardOverviewData,
  KeyBoardParams,
  KeyCheckinPayload,
  KeyCheckoutPayload,
  KeyMovementItem,
  KeyMovementListParams,
  KeyMovementPaginatedData,
} from "@/types/keyMovement";
import { PaginationMeta } from "@/types/shared";

export interface KeyMovementState {
  movements: KeyMovementItem[];
  lastMovement: KeyMovementItem | null;
  pagination: PaginationMeta;
  boardKeys: BoardKeyItem[];
  currentlyPickedKeys: BoardKeyItem[];
  mostPickedKeys: BoardKeyItem[];
  boardLoading: boolean;
  boardError: string | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  successMessage: string | null;
}

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  page_size: 20,
  total_records: 0,
  total_pages: 1,
};

const initialState: KeyMovementState = {
  movements: [],
  lastMovement: null,
  pagination: DEFAULT_PAGINATION,
  boardKeys: [],
  currentlyPickedKeys: [],
  mostPickedKeys: [],
  boardLoading: false,
  boardError: null,
  loading: false,
  submitting: false,
  error: null,
  successMessage: null,
};

const keyMovementSlice = createSlice({
  name: "keyMovements",
  initialState,
  reducers: {
    // Listagem
    fetchKeyMovementsRequest(
      state,
      _action: PayloadAction<KeyMovementListParams | undefined>
    ) {
      state.loading = true;
      state.error = null;
    },
    fetchKeyMovementsSuccess(
      state,
      action: PayloadAction<KeyMovementPaginatedData>
    ) {
      state.loading = false;
      state.movements = Array.isArray(action.payload?.items)
        ? action.payload.items
        : [];
      state.pagination = action.payload?.pagination ?? DEFAULT_PAGINATION;
      state.error = null;
    },
    fetchKeyMovementsFailure(state, action: PayloadAction<string>) {
      state.loading = false;
      state.error = action.payload;
    },

    // Quadro de Chaves (Picked / Most Picked)
    fetchKeyBoardRequest(
      state,
      _action: PayloadAction<KeyBoardParams | undefined>
    ) {
      state.boardLoading = true;
      state.boardError = null;
    },
    fetchKeyBoardSuccess(
      state,
      action: PayloadAction<KeyBoardOverviewData>
    ) {
      state.boardLoading = false;
      state.boardKeys = Array.isArray(action.payload?.keys)
        ? action.payload.keys
        : [];
      state.currentlyPickedKeys = Array.isArray(
        action.payload?.currently_picked_keys
      )
        ? action.payload.currently_picked_keys
        : [];
      state.mostPickedKeys = Array.isArray(action.payload?.most_picked_keys)
        ? action.payload.most_picked_keys
        : [];
      state.boardError = null;
    },
    fetchKeyBoardFailure(state, action: PayloadAction<string>) {
      state.boardLoading = false;
      state.boardError = action.payload;
    },

    // Checkout (Retirada simples ou em lote)
    checkoutKeyRequest(state, _action: PayloadAction<KeyCheckoutPayload>) {
      state.submitting = true;
      state.error = null;
      state.successMessage = null;
    },
    checkoutKeySuccess(
      state,
      action: PayloadAction<KeyMovementItem | KeyMovementItem[]>
    ) {
      state.submitting = false;
      const createdList = Array.isArray(action.payload)
        ? action.payload
        : [action.payload];

      if (createdList.length > 0) {
        state.lastMovement = createdList[0];
        const createdIds = new Set(createdList.map((m) => m.public_id));
        state.movements = [
          ...createdList,
          ...state.movements.filter((item) => !createdIds.has(item.public_id)),
        ];

        // Atualização otimista no Quadro de Chaves até o refetch concluir
        const movByKeyId = new Map(
          createdList.map((m) => [m.key_public_id, m])
        );
        state.boardKeys = state.boardKeys.map((bk) => {
          const mov = movByKeyId.get(bk.public_id);
          if (!mov) return bk;
          return {
            ...bk,
            is_currently_picked: true,
            status_code: "IN_USE",
            status_name: "Em uso",
            status_color: "#F59E0B",
            pickup_count: (bk.pickup_count || 0) + 1,
            active_movement: {
              public_id: mov.public_id,
              checkout_time: mov.checkout_time,
              requester_public_id: mov.requester_user_public_id,
              requester_name: mov.requester_user?.name ?? "",
              requester_registration_number:
                mov.requester_user?.registration_number ?? "",
              requester_phone: mov.requester_user?.phone ?? null,
            },
          };
        });
      }

      state.error = null;

      if (createdList.length > 1) {
        const codes = createdList
          .map((m) => m.key?.identifier_code)
          .filter(Boolean)
          .join(", ");
        const requester = createdList[0]?.requester_user?.name ?? "";
        state.successMessage = requester
          ? `${createdList.length} chaves (${codes}) retiradas por ${requester}.`
          : `${createdList.length} retiradas registradas com sucesso.`;
      } else {
        const single = createdList[0];
        const code = single?.key?.identifier_code ?? "";
        const requester = single?.requester_user?.name ?? "";
        state.successMessage =
          code && requester
            ? `Chave ${code} retirada por ${requester}.`
            : "Retirada de chave registrada com sucesso.";
      }
    },
    checkoutKeyFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
    },

    // Check-in (Devolução simples ou em lote)
    checkinKeyRequest(
      state,
      _action: PayloadAction<{
        keyPublicId: string;
        payload: KeyCheckinPayload;
      }>
    ) {
      state.submitting = true;
      state.error = null;
      state.successMessage = null;
    },
    checkinKeySuccess(
      state,
      action: PayloadAction<KeyMovementItem | KeyMovementItem[]>
    ) {
      state.submitting = false;
      const updatedList = Array.isArray(action.payload)
        ? action.payload
        : [action.payload];

      if (updatedList.length > 0) {
        state.lastMovement = updatedList[0];
        const updatedMap = new Map(
          updatedList.map((item) => [item.public_id, item])
        );
        const remainingNew = updatedList.filter(
          (u) => !state.movements.some((m) => m.public_id === u.public_id)
        );
        state.movements = [
          ...remainingNew,
          ...state.movements.map(
            (item) => updatedMap.get(item.public_id) ?? item
          ),
        ];

        // Atualização otimista no Quadro de Chaves até o refetch concluir
        const returnedKeyIds = new Set(
          updatedList.map((m) => m.key_public_id)
        );
        state.boardKeys = state.boardKeys.map((bk) => {
          if (!returnedKeyIds.has(bk.public_id)) return bk;
          return {
            ...bk,
            is_currently_picked: false,
            status_code: "AVAILABLE",
            status_name: "Disponivel",
            status_color: "#10B981",
            active_movement: null,
          };
        });
        state.currentlyPickedKeys = state.currentlyPickedKeys.filter(
          (bk) => !returnedKeyIds.has(bk.public_id)
        );
      }

      state.error = null;

      if (updatedList.length > 1) {
        const codes = updatedList
          .map((m) => m.key?.identifier_code)
          .filter(Boolean)
          .join(", ");
        const returnUser = updatedList[0]?.return_user?.name ?? "";
        state.successMessage = returnUser
          ? `${updatedList.length} chaves (${codes}) devolvidas por ${returnUser}.`
          : `${updatedList.length} devoluções registradas com sucesso.`;
      } else {
        const single = updatedList[0];
        const code = single?.key?.identifier_code ?? "";
        const returnUser = single?.return_user?.name ?? "";
        state.successMessage =
          code && returnUser
            ? `Chave ${code} devolvida por ${returnUser}.`
            : "Devolução de chave registrada com sucesso.";
      }
    },
    checkinKeyFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
    },

    // Feedback
    clearKeyMovementFeedback(state) {
      state.error = null;
      state.successMessage = null;
    },
  },
});

export const {
  fetchKeyMovementsRequest,
  fetchKeyMovementsSuccess,
  fetchKeyMovementsFailure,
  fetchKeyBoardRequest,
  fetchKeyBoardSuccess,
  fetchKeyBoardFailure,
  checkoutKeyRequest,
  checkoutKeySuccess,
  checkoutKeyFailure,
  checkinKeyRequest,
  checkinKeySuccess,
  checkinKeyFailure,
  clearKeyMovementFeedback,
} = keyMovementSlice.actions;

export default keyMovementSlice.reducer;