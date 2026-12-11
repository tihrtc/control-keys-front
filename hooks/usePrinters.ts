"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearPrinterFeedback,
  createPrinterRequest,
  deletePrinterRequest,
  fetchPrinterDetailRequest,
  fetchPrintersRequest,
  fetchSystemPrintersRequest,
  printCollaboratorLabelRequest,
  printKeyLabelsRequest,
  setSelectedPrinter,
  updatePrinterRequest,
} from "@/store/slices/printerSlice";
import { SelectOption } from "@/types/shared";
import {
  CreatePrinterPayload,
  LabelSizeType,
  PrintCollaboratorLabelPayload,
  PrintKeyLabelsPayload,
  PrinterListParams,
  PrinterTableItem,
  SelectedPrinterItem,
  SystemPrinterItem,
  UpdatePrinterPayload,
} from "@/types/printer";

export type PrinterSortField =
  | "name"
  | "systemName"
  | "location"
  | "defaultLabelSize"
  | "isActive";

export type SortDirection = "asc" | "desc";

export interface PrinterRowItem {
  id: string;
  publicId: string;
  name: string;
  systemName: string;
  location?: string | null;
  defaultLabelSize: LabelSizeType;
  isDefault: boolean;
  isActive: boolean;
}

export function usePrinters(options?: { autoLoadSystemPrinters?: boolean }) {
  const dispatch = useAppDispatch();
  const printersState = useAppSelector((state) => state.printers);

  // Seleção em lote
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Filtros
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  // Ordenação e Paginação
  const [sortField, setSortField] = useState<PrinterSortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(20);

  // Feedback local
  const [localSuccessMessage, setLocalSuccessMessage] = useState<string | null>(
    null
  );
  const [localErrorMessage, setLocalErrorMessage] = useState<string | null>(
    null
  );

  const initialLoadDoneRef = useRef<boolean>(false);

  // ==========================================
  // Carregamento de Impressoras do Sistema (SO / CUPS)
  // ==========================================

  const refreshSystemPrinters = useCallback(() => {
    dispatch(fetchSystemPrintersRequest());
  }, [dispatch]);

  useEffect(() => {
    if (options?.autoLoadSystemPrinters === false) return;
    if (initialLoadDoneRef.current) return;
    initialLoadDoneRef.current = true;

    refreshSystemPrinters();
  }, [options?.autoLoadSystemPrinters, refreshSystemPrinters]);

  const systemPrinters = useMemo<SystemPrinterItem[]>(() => {
    return Array.isArray(printersState?.systemPrinters)
      ? printersState.systemPrinters
      : [];
  }, [printersState?.systemPrinters]);

  const systemPrinterOptions = useMemo<SelectOption[]>(() => {
    return systemPrinters.map((p) => ({
      value: p.name,
      label: p.is_default ? `${p.name} (Padrão)` : p.name,
    }));
  }, [systemPrinters]);

  const defaultSystemPrinterName = useMemo<string>(() => {
    if (systemPrinters.length === 0) return "";
    const defaultItem = systemPrinters.find((p) => p.is_default);
    if (defaultItem) return defaultItem.name;

    const zebraItem = systemPrinters.find((p) =>
      /zebra|zd230|zdesigner/i.test(p.name)
    );
    if (zebraItem) return zebraItem.name;

    return systemPrinters[0].name;
  }, [systemPrinters]);

  // ==========================================
  // Listagem Paginada (CRUD opcional)
  // ==========================================

  const buildPrintersQueryParams = useCallback(
    (pageOverride?: number): PrinterListParams => {
      return {
        page: pageOverride ?? currentPage,
        page_size: itemsPerPage,
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
        ...(statusFilter === "ACTIVE" ? { is_active: true } : {}),
        ...(statusFilter === "INACTIVE" ? { is_active: false } : {}),
      };
    },
    [currentPage, itemsPerPage, searchQuery, statusFilter]
  );

  const fetchCurrentPrintersPage = useCallback(
    (pageOverride?: number) => {
      dispatch(fetchPrintersRequest(buildPrintersQueryParams(pageOverride)));
    },
    [dispatch, buildPrintersQueryParams]
  );

  const refreshAll = useCallback(() => {
    refreshSystemPrinters();
    fetchCurrentPrintersPage();
  }, [refreshSystemPrinters, fetchCurrentPrintersPage]);

  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds([]);
  }, [searchQuery, statusFilter, itemsPerPage]);

  useEffect(() => {
    setSelectedIds([]);
  }, [currentPage, sortField, sortDirection]);

  const printers = useMemo<PrinterRowItem[]>(() => {
    const source = Array.isArray(printersState?.printers)
      ? printersState.printers
      : [];

    return source.map((p: PrinterTableItem) => ({
      id: p.public_id,
      publicId: p.public_id,
      name: p.name,
      systemName: p.system_name,
      location: p.location ?? null,
      defaultLabelSize: p.default_label_size ?? "50x30",
      isDefault: Boolean(p.is_default),
      isActive: Boolean(p.is_active),
    }));
  }, [printersState?.printers]);

  const filteredPrinters = useMemo(() => {
    const filtered = printers.filter((item) => {
      if (statusFilter === "ACTIVE" && !item.isActive) return false;
      if (statusFilter === "INACTIVE" && item.isActive) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      let comparison = 0;
      if (sortField === "isActive") {
        comparison = Number(b.isActive) - Number(a.isActive);
      } else {
        const valA = String(a[sortField] ?? "").toLowerCase();
        const valB = String(b[sortField] ?? "").toLowerCase();
        comparison = valA.localeCompare(valB, "pt-BR", { numeric: true });
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [printers, statusFilter, sortField, sortDirection]);

  const totalItems =
    printersState?.pagination?.total_items ?? filteredPrinters.length;
  const totalPages = Math.max(1, printersState?.pagination?.total_pages ?? 1);
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedPrinters = filteredPrinters;

  const hasActiveFilters = Boolean(searchQuery.trim() || statusFilter);

  const resetFilters = useCallback(() => {
    setSearchQuery("");
    setStatusFilter("");
    setCurrentPage(1);
  }, []);

  const toggleSort = useCallback(
    (field: PrinterSortField) => {
      if (sortField === field) {
        setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setSortField(field);
        setSortDirection("asc");
      }
    },
    [sortField]
  );

  // Seleção em lote
  const allOnPageSelected =
    paginatedPrinters.length > 0 &&
    paginatedPrinters.every((p) => selectedIds.includes(p.id));

  const toggleSelectAllOnPage = useCallback(
    (checked: boolean) => {
      if (checked) {
        setSelectedIds(paginatedPrinters.map((p) => p.id));
      } else {
        setSelectedIds([]);
      }
    },
    [paginatedPrinters]
  );

  const toggleSelectOne = useCallback((id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked
        ? prev.includes(id)
          ? prev
          : [...prev, id]
        : prev.filter((x) => x !== id)
    );
  }, []);

  const selectedPrinters = useMemo(
    () => printers.filter((p) => selectedIds.includes(p.id)),
    [printers, selectedIds]
  );

  // ==========================================
  // Modais e Impressão Térmica (Colaborador e Chaves)
  // ==========================================

  const openPrinterDetail = useCallback(
    (printer: PrinterRowItem) => {
      const initial: SelectedPrinterItem = {
        public_id: printer.publicId,
        name: printer.name,
        system_name: printer.systemName,
        location: printer.location ?? null,
        default_label_size: printer.defaultLabelSize,
        is_default: printer.isDefault,
        is_active: printer.isActive,
      };
      dispatch(setSelectedPrinter(initial));
      dispatch(fetchPrinterDetailRequest(printer.publicId));
    },
    [dispatch]
  );

  const clearSelectedPrinter = useCallback(() => {
    dispatch(setSelectedPrinter(null));
  }, [dispatch]);

  const printCollaboratorLabel = useCallback(
    (payload: PrintCollaboratorLabelPayload) => {
      setLocalSuccessMessage(null);
      setLocalErrorMessage(null);
      dispatch(printCollaboratorLabelRequest(payload));
    },
    [dispatch]
  );

  const printKeyLabels = useCallback(
    (payload: PrintKeyLabelsPayload) => {
      setLocalSuccessMessage(null);
      setLocalErrorMessage(null);
      dispatch(printKeyLabelsRequest(payload));
    },
    [dispatch]
  );

  const createPrinter = useCallback(
    (payload: CreatePrinterPayload) => {
      dispatch(createPrinterRequest(payload));
    },
    [dispatch]
  );

  const updatePrinter = useCallback(
    (publicId: string, payload: UpdatePrinterPayload) => {
      dispatch(updatePrinterRequest({ publicId, payload }));
    },
    [dispatch]
  );

  const deletePrinter = useCallback(
    (publicId: string) => {
      dispatch(deletePrinterRequest(publicId));
    },
    [dispatch]
  );

  const clearFeedback = useCallback(() => {
    setLocalSuccessMessage(null);
    setLocalErrorMessage(null);
    dispatch(clearPrinterFeedback());
  }, [dispatch]);

  const successMessage =
    localSuccessMessage ?? printersState?.feedbackMessage ?? null;
  const errorMessage =
    localErrorMessage ??
    printersState?.printError ??
    printersState?.error ??
    null;

  return {
    // Impressoras do sistema (CUPS / SO)
    systemPrinters,
    systemPrinterOptions,
    defaultSystemPrinterName,
    loadingSystemPrinters: Boolean(printersState?.loadingSystemPrinters),
    refreshSystemPrinters,

    // Impressão térmica (Zebra ZD230)
    printing: Boolean(printersState?.printing),
    lastPrintJob: printersState?.lastPrintJob ?? null,
    printError: printersState?.printError ?? null,
    printCollaboratorLabel,
    printKeyLabels,

    // Dados paginados e estados
    printers,
    filteredPrinters,
    paginatedPrinters,
    selectedPrinter: printersState?.selectedPrinter ?? null,
    isLoading: Boolean(printersState?.loading),
    loadingDetail: Boolean(printersState?.loadingDetail),
    submitting: Boolean(printersState?.submitting),

    // Feedbacks
    successMessage,
    setSuccessMessage: setLocalSuccessMessage,
    errorMessage,
    setErrorMessage: setLocalErrorMessage,
    clearFeedback,

    // Filtros
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    hasActiveFilters,
    resetFilters,

    // Ordenação e Paginação
    sortField,
    setSortField,
    sortDirection,
    setSortDirection,
    toggleSort,
    currentPage: safeCurrentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    totalItems,
    totalPages,

    // Seleção em lote
    selectedIds,
    setSelectedIds,
    selectedPrinters,
    allOnPageSelected,
    toggleSelectAllOnPage,
    toggleSelectOne,

    // Modais e CRUD
    openPrinterDetail,
    clearSelectedPrinter,
    fetchCurrentPrintersPage,
    refreshAll,
    createPrinter,
    updatePrinter,
    deletePrinter,
  };
}