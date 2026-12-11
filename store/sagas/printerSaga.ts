import { call, put, takeLatest } from "redux-saga/effects";
import { PayloadAction } from "@reduxjs/toolkit";
import { printerService, SystemPrinter } from "@/services/printerService";
import {
  CreatePrinterPayload,
  PaginatedPrintersData,
  PrintCollaboratorLabelPayload,
  PrintJobResult,
  PrintKeyLabelsPayload,
  PrinterItem,
  PrinterListParams,
  SystemPrinterItem,
  UpdatePrinterPayload,
} from "@/types/printer";
import {
  createPrinterFailure,
  createPrinterRequest,
  createPrinterSuccess,
  deletePrinterFailure,
  deletePrinterRequest,
  deletePrinterSuccess,
  fetchPrinterDetailFailure,
  fetchPrinterDetailRequest,
  fetchPrinterDetailSuccess,
  fetchPrintersFailure,
  fetchPrintersRequest,
  fetchPrintersSuccess,
  fetchSystemPrintersFailure,
  fetchSystemPrintersRequest,
  fetchSystemPrintersSuccess,
  printCollaboratorLabelFailure,
  printCollaboratorLabelRequest,
  printCollaboratorLabelSuccess,
  printKeyLabelsFailure,
  printKeyLabelsRequest,
  printKeyLabelsSuccess,
  updatePrinterFailure,
  updatePrinterRequest,
  updatePrinterSuccess,
} from "@/store/slices/printerSlice";

function extractErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const data = (
      error as { response?: { data?: { message?: string; detail?: unknown } } }
    ).response?.data;

    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }
    if (typeof data?.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      const first = data.detail[0] as { msg?: string };
      if (typeof first?.msg === "string" && first.msg.trim()) {
        return first.msg;
      }
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

function* handleFetchSystemPrinters() {
  try {
    const printers: SystemPrinter[] = yield call([
      printerService,
      printerService.listSystemPrinters,
    ]);

    const normalized: SystemPrinterItem[] = (printers ?? []).map((item) => ({
      name: item.name,
      is_default: Boolean(item.isDefault),
      status: item.status ?? null,
      is_online: item.isOnline ?? true,
    }));

    yield put(fetchSystemPrintersSuccess(normalized));
  } catch (error) {
    yield put(
      fetchSystemPrintersFailure(
        extractErrorMessage(
          error,
          "Erro ao carregar impressoras disponíveis no sistema."
        )
      )
    );
  }
}

function* handleFetchPrinters(
  action: PayloadAction<PrinterListParams | undefined>
) {
  try {
    const params = action.payload ?? {};
    const serviceAny = printerService as unknown as {
      search?: (p: PrinterListParams) => Promise<PaginatedPrintersData>;
    };

    if (typeof serviceAny.search === "function") {
      const payload: PaginatedPrintersData = yield call(
        [printerService, serviceAny.search],
        params
      );
      yield put(fetchPrintersSuccess(payload));
      return;
    }

    const systemPrinters: SystemPrinter[] = yield call([
      printerService,
      printerService.listSystemPrinters,
    ]);

    const items = (systemPrinters ?? []).map((p) => ({
      public_id: p.ip || p.name,
      name: p.name,
      system_name: p.ip || p.name,
      default_label_size: "50x30" as const,
      dpi: 203,
      is_default: Boolean(p.isDefault),
      is_active: p.isOnline ?? true,
    }));

    yield put(
      fetchPrintersSuccess({
        items,
        page: 1,
        page_size: items.length || 20,
        total_items: items.length,
        total_pages: 1,
      })
    );
  } catch (error) {
    yield put(
      fetchPrintersFailure(
        extractErrorMessage(error, "Erro ao carregar impressoras.")
      )
    );
  }
}

function* handleFetchPrinterDetail(action: PayloadAction<string>) {
  try {
    const serviceAny = printerService as unknown as {
      getById?: (id: string) => Promise<PrinterItem>;
    };
    if (typeof serviceAny.getById !== "function") {
      throw new Error("Consulta detalhada de impressora não implementada.");
    }
    const printer: PrinterItem = yield call(
      [printerService, serviceAny.getById],
      action.payload
    );
    yield put(fetchPrinterDetailSuccess(printer));
  } catch (error) {
    yield put(
      fetchPrinterDetailFailure(
        extractErrorMessage(error, "Erro ao carregar detalhes da impressora.")
      )
    );
  }
}

function* handleCreatePrinter(action: PayloadAction<CreatePrinterPayload>) {
  try {
    const serviceAny = printerService as unknown as {
      create?: (payload: CreatePrinterPayload) => Promise<PrinterItem>;
    };
    if (typeof serviceAny.create !== "function") {
      throw new Error("Cadastro de impressora não implementado.");
    }
    const created: PrinterItem = yield call(
      [printerService, serviceAny.create],
      action.payload
    );
    yield put(createPrinterSuccess(created));
  } catch (error) {
    yield put(
      createPrinterFailure(
        extractErrorMessage(error, "Erro ao cadastrar impressora.")
      )
    );
  }
}

function* handleUpdatePrinter(
  action: PayloadAction<{ publicId: string; payload: UpdatePrinterPayload }>
) {
  try {
    const serviceAny = printerService as unknown as {
      update?: (
        id: string,
        payload: UpdatePrinterPayload
      ) => Promise<PrinterItem>;
    };
    if (typeof serviceAny.update !== "function") {
      throw new Error("Atualização de impressora não implementada.");
    }
    const updated: PrinterItem = yield call(
      [printerService, serviceAny.update],
      action.payload.publicId,
      action.payload.payload
    );
    yield put(updatePrinterSuccess(updated));
  } catch (error) {
    yield put(
      updatePrinterFailure(
        extractErrorMessage(error, "Erro ao atualizar impressora.")
      )
    );
  }
}

function* handleDeletePrinter(action: PayloadAction<string>) {
  try {
    const serviceAny = printerService as unknown as {
      remove?: (id: string) => Promise<void>;
    };
    if (typeof serviceAny.remove !== "function") {
      throw new Error("Exclusão de impressora não implementada.");
    }
    yield call([printerService, serviceAny.remove], action.payload);
    yield put(deletePrinterSuccess(action.payload));
  } catch (error) {
    yield put(
      deletePrinterFailure(
        extractErrorMessage(error, "Erro ao remover impressora.")
      )
    );
  }
}

function* handlePrintCollaboratorLabel(
  action: PayloadAction<PrintCollaboratorLabelPayload>
) {
  try {
    const p = action.payload;
    const result: PrintJobResult = yield call(
      [printerService, printerService.printCollaboratorLabel],
      {
        printerName: p.printer_name,
        labelSize: p.label_size,
        copies: p.copies ?? 1,
        collaboratorPublicId: p.collaborator_public_id ?? null,
        collaboratorName: p.collaborator_name,
        registrationNumber: p.registration_number ?? null,
        cpf: p.cpf ?? null,
        department: p.department_name ?? null,
      }
    );
    yield put(printCollaboratorLabelSuccess(result));
  } catch (error) {
    yield put(
      printCollaboratorLabelFailure(
        extractErrorMessage(
          error,
          "Falha ao enviar etiqueta do colaborador para a impressora."
        )
      )
    );
  }
}

function* handlePrintKeyLabels(action: PayloadAction<PrintKeyLabelsPayload>) {
  try {
    const result: PrintJobResult = yield call(
      [printerService, printerService.printKeyLabels],
      action.payload
    );
    yield put(printKeyLabelsSuccess(result));
  } catch (error) {
    yield put(
      printKeyLabelsFailure(
        extractErrorMessage(
          error,
          "Falha ao enviar etiqueta(s) de chave para a impressora."
        )
      )
    );
  }
}

export function* printerSaga() {
  yield takeLatest(
    fetchSystemPrintersRequest.type,
    handleFetchSystemPrinters
  );
  yield takeLatest(fetchPrintersRequest.type, handleFetchPrinters);
  yield takeLatest(fetchPrinterDetailRequest.type, handleFetchPrinterDetail);
  yield takeLatest(createPrinterRequest.type, handleCreatePrinter);
  yield takeLatest(updatePrinterRequest.type, handleUpdatePrinter);
  yield takeLatest(deletePrinterRequest.type, handleDeletePrinter);
  yield takeLatest(
    printCollaboratorLabelRequest.type,
    handlePrintCollaboratorLabel
  );
  yield takeLatest(printKeyLabelsRequest.type, handlePrintKeyLabels);
}