import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { PaginationMeta } from "@/types/shared";
import {
  CreatePrinterPayload,
  PaginatedPrintersData,
  PrintCollaboratorLabelPayload,
  PrintJobResult,
  PrintKeyLabelsPayload,
  PrinterItem,
  PrinterListParams,
  PrinterTableItem,
  SelectedPrinterItem,
  SystemPrinterItem,
  UpdatePrinterPayload,
} from "@/types/printer";

export interface PrinterState {
  printers: PrinterTableItem[];
  systemPrinters: SystemPrinterItem[];
  selectedPrinter: SelectedPrinterItem | null;
  lastPrintJob: PrintJobResult | null;
  pagination: PaginationMeta | null;
  loading: boolean;
  loadingSystemPrinters: boolean;
  loadingDetail: boolean;
  printing: boolean;
  submitting: boolean;
  error: string | null;
  printError: string | null;
  feedbackMessage: string | null;
}

const initialState: PrinterState = {
  printers: [],
  systemPrinters: [],
  selectedPrinter: null,
  lastPrintJob: null,
  pagination: null,
  loading: false,
  loadingSystemPrinters: false,
  loadingDetail: false,
  printing: false,
  submitting: false,
  error: null,
  printError: null,
  feedbackMessage: null,
};

function toTableItem(incoming: PrinterItem): PrinterTableItem {
  return {
    public_id: incoming.public_id,
    name: incoming.name,
    system_name: incoming.system_name,
    location: incoming.location ?? null,
    default_label_size: incoming.default_label_size ?? "50x30",
    is_default: Boolean(incoming.is_default),
    is_active: Boolean(incoming.is_active),
  };
}

function upsertPrinterInList(
  list: PrinterTableItem[],
  incoming: PrinterItem
): PrinterTableItem[] {
  const tableItem = toTableItem(incoming);
  const index = list.findIndex((item) => item.public_id === tableItem.public_id);
  if (index === -1) {
    return [tableItem, ...list];
  }
  const updated = [...list];
  updated[index] = { ...updated[index], ...tableItem };
  return updated;
}

const printerSlice = createSlice({
  name: "printers",
  initialState,
  reducers: {
    // Impressoras detectadas no cache/SO
    fetchSystemPrintersRequest(state) {
      state.loadingSystemPrinters = true;
      state.error = null;
    },
    fetchSystemPrintersSuccess(
      state,
      action: PayloadAction<SystemPrinterItem[]>
    ) {
      state.loadingSystemPrinters = false;
      state.systemPrinters = action.payload ?? [];
      state.error = null;
    },
    fetchSystemPrintersFailure(state, action: PayloadAction<string>) {
      state.loadingSystemPrinters = false;
      state.error = action.payload;
    },

    // Listagem paginada
    fetchPrintersRequest(
      state,
      _action: PayloadAction<PrinterListParams | undefined>
    ) {
      state.loading = true;
      state.error = null;
    },
    fetchPrintersSuccess(
      state,
      action: PayloadAction<
        PaginatedPrintersData & { pagination?: PaginationMeta | null }
      >
    ) {
      state.loading = false;
      state.printers = action.payload.items ?? [];
      state.pagination = action.payload.pagination ?? {
        page: action.payload.page,
        page_size: action.payload.page_size,
        total_items: action.payload.total_items,
        total_pages: action.payload.total_pages,
        has_next: action.payload.page < action.payload.total_pages,
        has_previous: action.payload.page > 1,
      };
      state.error = null;
    },
    fetchPrintersFailure(state, action: PayloadAction<string>) {
      state.loading = false;
      state.error = action.payload;
    },

    // Detalhe completo
    fetchPrinterDetailRequest(state, _action: PayloadAction<string>) {
      state.loadingDetail = true;
      state.error = null;
    },
    fetchPrinterDetailSuccess(state, action: PayloadAction<PrinterItem>) {
      state.loadingDetail = false;
      state.selectedPrinter = {
        ...(state.selectedPrinter?.public_id === action.payload.public_id
          ? state.selectedPrinter
          : {}),
        ...action.payload,
      };
      state.printers = upsertPrinterInList(state.printers, action.payload);
    },
    fetchPrinterDetailFailure(state, action: PayloadAction<string>) {
      state.loadingDetail = false;
      state.error = action.payload;
    },

    // Criação no cache/estado
    createPrinterRequest(state, _action: PayloadAction<CreatePrinterPayload>) {
      state.submitting = true;
      state.error = null;
      state.feedbackMessage = null;
    },
    createPrinterSuccess(state, action: PayloadAction<PrinterItem>) {
      state.submitting = false;
      state.selectedPrinter = action.payload;
      state.printers = upsertPrinterInList(state.printers, action.payload);

      const displayName = `${action.payload.name} (${action.payload.system_name})`;
      const exists = state.systemPrinters.some((p) => p.name === displayName);
      if (!exists) {
        state.systemPrinters = [
          ...(action.payload.is_default
            ? state.systemPrinters.map((p) => ({ ...p, is_default: false }))
            : state.systemPrinters),
          {
            name: displayName,
            is_default: Boolean(action.payload.is_default),
            status: "Ready",
            is_online: true,
          },
        ];
      }

      state.error = null;
      state.feedbackMessage = "Impressora cadastrada com sucesso.";
    },
    createPrinterFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
    },

    // Atualização
    updatePrinterRequest(
      state,
      _action: PayloadAction<{
        publicId: string;
        payload: UpdatePrinterPayload;
      }>
    ) {
      state.submitting = true;
      state.error = null;
      state.feedbackMessage = null;
    },
    updatePrinterSuccess(state, action: PayloadAction<PrinterItem>) {
      state.submitting = false;
      state.selectedPrinter = action.payload;
      state.printers = upsertPrinterInList(state.printers, action.payload);
      state.error = null;
      state.feedbackMessage = "Impressora atualizada com sucesso.";
    },
    updatePrinterFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
    },

    // Exclusão no cache/estado
    deletePrinterRequest(state, _action: PayloadAction<string>) {
      state.submitting = true;
      state.error = null;
      state.feedbackMessage = null;
    },
    deletePrinterSuccess(state, action: PayloadAction<string>) {
      state.submitting = false;
      const removed = state.printers.find(
        (item) => item.public_id === action.payload
      );
      state.printers = state.printers.filter(
        (item) => item.public_id !== action.payload
      );
      if (removed) {
        const displayName = `${removed.name} (${removed.system_name})`;
        state.systemPrinters = state.systemPrinters.filter(
          (p) => p.name !== displayName && p.name !== action.payload
        );
      }
      if (state.selectedPrinter?.public_id === action.payload) {
        state.selectedPrinter = null;
      }
      state.error = null;
      state.feedbackMessage = "Impressora removida com sucesso.";
    },
    deletePrinterFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
    },

    // Impressão de etiqueta de colaborador
    printCollaboratorLabelRequest(
      state,
      _action: PayloadAction<PrintCollaboratorLabelPayload>
    ) {
      state.printing = true;
      state.printError = null;
      state.feedbackMessage = null;
    },
    printCollaboratorLabelSuccess(
      state,
      action: PayloadAction<PrintJobResult>
    ) {
      state.printing = false;
      state.lastPrintJob = action.payload;
      state.printError = null;
      state.feedbackMessage = "Etiqueta enviada para a impressora.";
    },
    printCollaboratorLabelFailure(state, action: PayloadAction<string>) {
      state.printing = false;
      state.printError = action.payload;
    },

    // Impressão de etiqueta(s) de chave
    printKeyLabelsRequest(
      state,
      _action: PayloadAction<PrintKeyLabelsPayload>
    ) {
      state.printing = true;
      state.printError = null;
      state.feedbackMessage = null;
    },
    printKeyLabelsSuccess(state, action: PayloadAction<PrintJobResult>) {
      state.printing = false;
      state.lastPrintJob = action.payload;
      state.printError = null;
      state.feedbackMessage = "Etiqueta(s) de chave enviada(s) para impressão.";
    },
    printKeyLabelsFailure(state, action: PayloadAction<string>) {
      state.printing = false;
      state.printError = action.payload;
    },

    // Utilitários de estado
    setSelectedPrinter(
      state,
      action: PayloadAction<SelectedPrinterItem | null>
    ) {
      state.selectedPrinter = action.payload;
    },
    clearPrinterFeedback(state) {
      state.error = null;
      state.printError = null;
      state.feedbackMessage = null;
    },
  },
});

export const {
  fetchSystemPrintersRequest,
  fetchSystemPrintersSuccess,
  fetchSystemPrintersFailure,
  fetchPrintersRequest,
  fetchPrintersSuccess,
  fetchPrintersFailure,
  fetchPrinterDetailRequest,
  fetchPrinterDetailSuccess,
  fetchPrinterDetailFailure,
  createPrinterRequest,
  createPrinterSuccess,
  createPrinterFailure,
  updatePrinterRequest,
  updatePrinterSuccess,
  updatePrinterFailure,
  deletePrinterRequest,
  deletePrinterSuccess,
  deletePrinterFailure,
  printCollaboratorLabelRequest,
  printCollaboratorLabelSuccess,
  printCollaboratorLabelFailure,
  printKeyLabelsRequest,
  printKeyLabelsSuccess,
  printKeyLabelsFailure,
  setSelectedPrinter,
  clearPrinterFeedback,
} = printerSlice.actions;

export default printerSlice.reducer;