"use client";

import React, { useMemo, useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  LuKeyRound,
  LuSearch,
  LuPlus,
  LuFilter,
  LuCircleCheck,
  LuClock,
  LuTriangleAlert,
  LuPrinter,
  LuTrash2,
  LuX,
  LuRotateCcw,
} from "react-icons/lu";
import {
  CustomDatePicker,
  CustomSelect,
  DialogModal,
  KeyFormModal,
  KeyLabelSingleView,
  PrintableA4Sheets,
  KeysTable,
} from "@/components";
import { PermissionGate } from "@/components/common/PermissionGate";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  clearCommonSubdepartments,
  fetchCommonDepartmentsRequest,
  fetchCommonSubdepartmentsRequest,
} from "@/store/slices/commonSlice";
import { clearKeyFeedback } from "@/store/slices/keySlice";
import { useKeys, HasCopyFilter } from "@/hooks/useKeys";
import { useDialogModal } from "@/hooks/useDialogModal";
import { KeyTableItem, SelectedKeyItem } from "@/types/key";
import { SelectOption } from "@/types/shared";

const HAS_COPY_OPTIONS: SelectOption[] = [
  { value: "", label: "Cópia: Todos" },
  { value: "true", label: "Com cópia (Sim)" },
  { value: "false", label: "Sem cópia (Não)" },
];

export default function KeysPage() {
  const dispatch = useAppDispatch();

  const {
    statuses,
    departments,
    subdepartments,
    loadingDepartments,
    loadingSubdepartments,
  } = useAppSelector((state) => ({
    statuses: state.common?.statuses ?? [],
    departments: state.common?.departments ?? [],
    subdepartments: state.common?.subdepartments ?? [],
    loadingDepartments: Boolean(state.common?.loadingDepartments),
    loadingSubdepartments: Boolean(state.common?.loadingSubdepartments),
  }));

  const {
    keys,
    selectedKey,
    batchQrCodeItems,
    page,
    itemsPerPage,
    totalItems,
    totalPages,
    loading,
    loadingDetail,
    loadingQrCode,
    loadingBatchQrCode,
    submitting,
    error,
    successMessage,
    stats,

    blockOptions,
    floorOptions,
    statusOptions,
    blockFilterOptions,
    loadingLookups,
    currentBlockHasFloors,
    filterBlockHasFloors,

    currentPage,
    setCurrentPage,
    handleItemsPerPageChange,
    sortField,
    sortDirection,
    handleSort,
    filters,
    hasActiveFilters,
    handleFilterChange,
    handleSearchChange,
    handleResetFilters,

    handleFetchBatchQrCodes,
    handleClearBatchQrCodes,

    qrModalOpen,
    handleOpenQrModal,
    handleCloseQrModal,

    formModalOpen,
    editingKey,
    formData,
    formErrors,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleCloseFormModal,
    handleFormFieldChange,
    handleSubmitForm,
    handleDeleteKey,
  } = useKeys();

  const dialog = useDialogModal();

  // Mantém a ordem e os dados das chaves selecionadas através das páginas
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedKeysMap, setSelectedKeysMap] = useState<
    Record<string, KeyTableItem>
  >({});

  const [batchLabelsModalOpen, setBatchLabelsModalOpen] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const [printOrientation, setPrintOrientation] = useState<
    "landscape" | "portrait"
  >("portrait");
  const [printQueueKeys, setPrintQueueKeys] = useState<SelectedKeyItem[]>([]);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Carrega setores/departamentos disponíveis para filtros e formulário
  useEffect(() => {
    dispatch(fetchCommonDepartmentsRequest());
  }, [dispatch]);

  const activeDepartmentId = formModalOpen
    ? formData.department_id?.trim() || ""
    : filters.department_public_id?.trim() || "";

  // Carrega subsetores vinculados ao setor ativo (no modal quando aberto, ou nos filtros)
  useEffect(() => {
    if (!activeDepartmentId) {
      dispatch(clearCommonSubdepartments());
      return;
    }

    dispatch(
      fetchCommonSubdepartmentsRequest({
        department_public_id: activeDepartmentId,
      })
    );
  }, [dispatch, activeDepartmentId]);

  // Atualiza no cache os dados de chaves já selecionadas caso sejam editadas na página atual
  useEffect(() => {
    if (selectedIds.length === 0 || keys.length === 0) return;

    setSelectedKeysMap((prev) => {
      let changed = false;
      const next = { ...prev };

      for (const item of keys) {
        if (selectedIds.includes(item.public_id)) {
          next[item.public_id] = item;
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  }, [keys, selectedIds]);

  const handleDismissFeedback = useCallback(() => {
    dispatch(clearKeyFeedback());
  }, [dispatch]);

  const hasSelectedFilterBlock = Boolean(filters.block_public_id?.trim());
  const isFloorFilterEnabled = hasSelectedFilterBlock && filterBlockHasFloors;

  const hasSelectedFormBlock = Boolean(formData.block_id?.trim());
  const isFloorFormEnabled = hasSelectedFormBlock && currentBlockHasFloors;

  const normalizedBlockFilterOptions = useMemo<SelectOption[]>(() => {
    const source = Array.isArray(blockFilterOptions) ? blockFilterOptions : [];
    return source.map((opt) => ({
      value: opt.value === "ALL" ? "" : opt.value,
      label: opt.value === "ALL" ? "Todos os Blocos" : opt.label,
    }));
  }, [blockFilterOptions]);

  const normalizedFloorFilterOptions = useMemo<SelectOption[]>(() => {
    if (!isFloorFilterEnabled) {
      return [
        {
          value: "",
          label: !hasSelectedFilterBlock
            ? "Selecione um bloco primeiro"
            : "Bloco sem andares",
        },
      ];
    }
    const source = Array.isArray(floorOptions) ? floorOptions : [];
    return [{ value: "", label: "Todos os Andares" }, ...source];
  }, [floorOptions, isFloorFilterEnabled, hasSelectedFilterBlock]);

  const modalFloorOptions = useMemo<SelectOption[]>(() => {
    if (!isFloorFormEnabled) return [];
    return Array.isArray(floorOptions) ? floorOptions : [];
  }, [isFloorFormEnabled, floorOptions]);

  const departmentOptions = useMemo<SelectOption[]>(() => {
    const source = Array.isArray(departments) ? departments : [];
    return source.map((dept) => ({
      value: dept.public_id,
      label: dept.nome,
    }));
  }, [departments]);

  const departmentFilterOptions = useMemo<SelectOption[]>(() => {
    return [{ value: "", label: "Todos os Setores" }, ...departmentOptions];
  }, [departmentOptions]);

  const subdepartmentOptions = useMemo<SelectOption[]>(() => {
    if (!activeDepartmentId) return [];
    const source = Array.isArray(subdepartments) ? subdepartments : [];
    return source
      .filter(
        (sub) =>
          !sub.department_public_id ||
          sub.department_public_id === activeDepartmentId
      )
      .map((sub) => ({
        value: sub.public_id,
        label: sub.nome,
      }));
  }, [subdepartments, activeDepartmentId]);

  const subdepartmentFilterOptions = useMemo<SelectOption[]>(() => {
    if (!filters.department_public_id?.trim()) {
      return [{ value: "", label: "Selecione um setor primeiro" }];
    }
    return [{ value: "", label: "Todos os Subsetores" }, ...subdepartmentOptions];
  }, [filters.department_public_id, subdepartmentOptions]);

  const normalizedStatusFilterOptions = useMemo<SelectOption[]>(() => {
    const source = Array.isArray(statusOptions) ? statusOptions : [];
    return [{ value: "", label: "Todos os Status" }, ...source];
  }, [statusOptions]);

  const activeAdvancedCount = useMemo(() => {
    let count = 0;
    if (filters.identifier_code.trim()) count += 1;
    if (filters.key_number.trim()) count += 1;
    if (filters.room_name.trim()) count += 1;
    if (filters.has_copy !== "ALL") count += 1;
    if (filters.department_public_id.trim()) count += 1;
    if (filters.subdepartment_public_id.trim()) count += 1;
    if (filters.created_at.trim()) count += 1;
    if (filters.created_at_end.trim()) count += 1;
    return count;
  }, [filters]);

  const handleFilterDepartmentChange = useCallback(
    (nextDeptId: string) => {
      handleFilterChange("department_public_id", nextDeptId);
      if (nextDeptId !== filters.department_public_id) {
        handleFilterChange("subdepartment_public_id", "");
      }
    },
    [filters.department_public_id, handleFilterChange]
  );

  // Seleciona/desmarca todos os itens da página atual preservando seleções de outras páginas
  const handleSelectAll = useCallback(
    (checked: boolean) => {
      const currentPageIds = keys.map((item) => item.public_id);

      if (checked) {
        setSelectedIds((prev) => {
          const merged = new Set([...prev, ...currentPageIds]);
          return Array.from(merged);
        });
        setSelectedKeysMap((prev) => {
          const next = { ...prev };
          for (const item of keys) {
            next[item.public_id] = item;
          }
          return next;
        });
      } else {
        const currentSet = new Set(currentPageIds);
        setSelectedIds((prev) => prev.filter((id) => !currentSet.has(id)));
        setSelectedKeysMap((prev) => {
          const next = { ...prev };
          for (const id of currentPageIds) {
            delete next[id];
          }
          return next;
        });
      }
    },
    [keys]
  );

  const handleSelectOne = useCallback(
    (publicId: string, checked: boolean) => {
      if (checked) {
        setSelectedIds((prev) =>
          prev.includes(publicId) ? prev : [...prev, publicId]
        );
        const found = keys.find((k) => k.public_id === publicId);
        if (found) {
          setSelectedKeysMap((prev) => ({ ...prev, [publicId]: found }));
        }
      } else {
        setSelectedIds((prev) => prev.filter((id) => id !== publicId));
        setSelectedKeysMap((prev) => {
          const next = { ...prev };
          delete next[publicId];
          return next;
        });
      }
    },
    [keys]
  );

  const handleClearSelection = useCallback(() => {
    setSelectedIds([]);
    setSelectedKeysMap({});
  }, []);

  /** Mescla os itens selecionados (de qualquer página) com os dados e qr_code retornados pelo POST /keys/qrcodes/batch */
  const batchPrintableKeys = useMemo<SelectedKeyItem[]>(() => {
    if (selectedIds.length === 0) return [];

    const currentById = new Map(keys.map((k) => [k.public_id, k]));
    const qrByPublicId = new Map(
      batchQrCodeItems.map((item) => [item.public_id, item])
    );

    return selectedIds
      .map((id) => {
        const baseItem = currentById.get(id) ?? selectedKeysMap[id];
        const qrItem = qrByPublicId.get(id);

        if (baseItem && qrItem) {
          return { ...baseItem, ...qrItem };
        }
        if (qrItem) {
          return { has_copy: false, ...qrItem };
        }
        return baseItem;
      })
      .filter((item): item is SelectedKeyItem => Boolean(item));
  }, [selectedIds, keys, selectedKeysMap, batchQrCodeItems]);

  const isMultiSelection = batchPrintableKeys.length > 1;

  const handleOpenBatchLabelsModal = useCallback(() => {
    if (selectedIds.length === 0) return;
    handleFetchBatchQrCodes(selectedIds);
    setBatchLabelsModalOpen(true);
  }, [selectedIds, handleFetchBatchQrCodes]);

  const handleCloseBatchLabelsModal = useCallback(() => {
    setBatchLabelsModalOpen(false);
    handleClearBatchQrCodes();
  }, [handleClearBatchQrCodes]);

  const triggerPrintSheets = useCallback(
    async (
      items: SelectedKeyItem[],
      orientation: "landscape" | "portrait" = printOrientation
    ) => {
      if (!Array.isArray(items) || items.length === 0 || isPrinting) return;

      setIsPrinting(true);
      setPrintOrientation(orientation);
      setPrintQueueKeys(items);

      try {
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              setTimeout(() => resolve(), 250);
            });
          });
        });

        const portalEl = document.querySelector('[data-print-portal="true"]');
        const imgs = Array.from(portalEl?.querySelectorAll("img") ?? []);

        await Promise.all(
          imgs.map((img) => {
            if (img.complete) return Promise.resolve();
            return new Promise<void>((resolve) => {
              const timer = setTimeout(() => resolve(), 1500);
              img.addEventListener(
                "load",
                () => {
                  clearTimeout(timer);
                  resolve();
                },
                { once: true }
              );
              img.addEventListener(
                "error",
                () => {
                  clearTimeout(timer);
                  resolve();
                },
                { once: true }
              );
            });
          })
        );

        window.print();
      } finally {
        setPrintQueueKeys([]);
        setIsPrinting(false);
      }
    },
    [isPrinting, printOrientation]
  );

  const handleRequestDeleteKey = useCallback(
    (item: SelectedKeyItem) => {
      dialog.confirmDanger({
        title: "Remover chave",
        description: (
          <>
            Deseja realmente remover a chave{" "}
            <strong className="text-primary font-semibold">
              {item.identifier_code}
              {item.room_name ? ` (${item.room_name})` : ""}
            </strong>
            ? Esta ação não poderá ser desfeita.
          </>
        ),
        confirmLabel: "Sim, remover",
        cancelLabel: "Cancelar",
        onConfirm: () => {
          handleDeleteKey(item.public_id);
          setSelectedIds((prev) => prev.filter((id) => id !== item.public_id));
          setSelectedKeysMap((prev) => {
            const next = { ...prev };
            delete next[item.public_id];
            return next;
          });
        },
      });
    },
    [dialog, handleDeleteKey]
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;

    const count = selectedIds.length;

    dialog.confirmDanger({
      title:
        count === 1 ? "Remover chave selecionada" : "Remover chaves selecionadas",
      description: (
        <>
          Deseja realmente remover{" "}
          <strong className="text-primary font-semibold">
            {count} {count === 1 ? "chave selecionada" : "chaves selecionadas"}
          </strong>
          ? Esta ação não poderá ser desfeita.
        </>
      ),
      confirmLabel: count === 1 ? "Sim, remover" : `Remover (${count})`,
      cancelLabel: "Cancelar",
      onConfirm: () => {
        selectedIds.forEach((id) => handleDeleteKey(id));
        handleClearSelection();
      },
    });
  }, [selectedIds, dialog, handleDeleteKey, handleClearSelection]);

  const normalizedKeyFormData = useMemo(
    () => ({
      identifier_code: formData.identifier_code ?? "",
      key_number: formData.key_number ?? "",
      room_name: formData.room_name ?? "",
      block_public_id: formData.block_id ?? "",
      floor_public_id: isFloorFormEnabled ? (formData.floor_id ?? "") : "",
      department_public_id: formData.department_id ?? "",
      subdepartment_public_id: formData.subdepartment_id ?? "",
      status_public_id: formData.status_id ?? "",
      has_copy: Boolean(formData.has_copy),
      notes: formData.notes ?? "",
    }),
    [formData, isFloorFormEnabled]
  );

  const handleKeyModalFieldChange = useCallback(
    (
      field:
        | "identifier_code"
        | "key_number"
        | "room_name"
        | "block_public_id"
        | "floor_public_id"
        | "department_public_id"
        | "subdepartment_public_id"
        | "status_public_id"
        | "has_copy"
        | "notes",
      value: string | boolean
    ) => {
      if (field === "block_public_id") {
        handleFormFieldChange("block_id", String(value));
        return;
      }
      if (field === "floor_public_id") {
        if (!isFloorFormEnabled) return;
        handleFormFieldChange("floor_id", String(value));
        return;
      }
      if (field === "department_public_id") {
        handleFormFieldChange("department_id", String(value));
        return;
      }
      if (field === "subdepartment_public_id") {
        handleFormFieldChange("subdepartment_id", String(value));
        return;
      }
      if (field === "status_public_id") {
        handleFormFieldChange("status_id", String(value));
        return;
      }
      handleFormFieldChange(
        field as
          | "identifier_code"
          | "key_number"
          | "room_name"
          | "has_copy"
          | "notes",
        value as never
      );
    },
    [handleFormFieldChange, isFloorFormEnabled]
  );

  return (
    <div className="min-h-screen bg-app text-primary transition-colors">
      <main className="max-w-360 mx-auto p-4 lg:p-6 space-y-5">
        {/* Cabeçalho da Página */}
        <div className="bg-surface border border-borderSubtle rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-badge-bg text-badge-text border border-brand/20">
              <LuKeyRound className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-primary">
                Controle de Chaves
              </h1>
              <p className="text-xs text-secondary mt-0.5">
                Claviculário hospitalar — {totalItems} chaves registradas
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <PermissionGate permission="keys.create">
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-hef-gradient text-white shadow-xs hover:opacity-95 transition cursor-pointer"
              >
                <LuPlus className="w-4 h-4" />
                Nova Chave
              </button>
            </PermissionGate>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Total Cadastrado</p>
              <p className="text-xl font-bold text-primary mt-0.5">
                {stats.total}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-badge-bg text-badge-text">
              <LuKeyRound className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Disponíveis</p>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {stats.available}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <LuCircleCheck className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Em Uso</p>
              <p className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                {stats.checkedOut}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <LuClock className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Manutenção / Perda</p>
              <p className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                {stats.maintenance}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
              <LuTriangleAlert className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Feedbacks */}
        {successMessage && (
          <div className="px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
            <span>{successMessage}</span>
            <button
              type="button"
              onClick={handleDismissFeedback}
              className="p-1 hover:opacity-75 cursor-pointer"
            >
              <LuX className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {error && !formModalOpen && (
          <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={handleDismissFeedback}
              className="p-1 hover:opacity-75 cursor-pointer"
            >
              <LuX className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Barra de Filtros */}
        <div className="bg-surface border border-borderSubtle rounded-2xl p-4 shadow-sm space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-4 relative">
              <LuSearch className="w-4 h-4 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Buscar por código, sala ou nº da chave..."
                className="w-full h-10 pl-9.5 pr-8 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary placeholder:text-secondary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand transition-all"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  title="Limpar busca"
                  className="text-secondary hover:text-primary absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md cursor-pointer"
                >
                  <LuX className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                options={normalizedBlockFilterOptions}
                value={filters.block_public_id}
                placeholder={
                  loadingLookups ? "Carregando..." : "Todos os Blocos"
                }
                onChange={(val: string) =>
                  handleFilterChange("block_public_id", val)
                }
              />
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                options={normalizedFloorFilterOptions}
                value={isFloorFilterEnabled ? filters.floor_public_id : ""}
                disabled={!isFloorFilterEnabled || loadingLookups}
                placeholder={
                  !hasSelectedFilterBlock
                    ? "Selecione um bloco"
                    : !filterBlockHasFloors
                    ? "Bloco sem andares"
                    : loadingLookups
                    ? "Carregando..."
                    : "Todos os Andares"
                }
                onChange={(val: string) =>
                  handleFilterChange("floor_public_id", val)
                }
              />
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                options={normalizedStatusFilterOptions}
                value={filters.status_public_id}
                placeholder={
                  loadingLookups ? "Carregando..." : "Todos os Status"
                }
                onChange={(val: string) =>
                  handleFilterChange("status_public_id", val)
                }
              />
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdvancedFilters((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  showAdvancedFilters || activeAdvancedCount > 0
                    ? "bg-badge-bg text-badge-text border-brand/30"
                    : "bg-subtle text-secondary hover:text-primary border-borderSubtle"
                }`}
              >
                <LuFilter className="w-3.5 h-3.5" />
                <span>Filtros</span>
                {activeAdvancedCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-brand text-white text-[10px]">
                    {activeAdvancedCount}
                  </span>
                )}
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  title="Limpar filtros"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle hover:bg-rose-500/10 text-secondary hover:text-rose-500 border border-borderSubtle transition cursor-pointer"
                >
                  <LuRotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {showAdvancedFilters && (
            <div className="pt-3 border-t border-borderSubtle grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                  Código Identificador
                </label>
                <input
                  type="text"
                  value={filters.identifier_code}
                  onChange={(e) =>
                    handleFilterChange("identifier_code", e.target.value)
                  }
                  placeholder="Ex: B1-TER-001"
                  className="w-full h-10 px-3 text-xs font-mono bg-subtle border border-borderSubtle rounded-xl text-primary placeholder:font-sans placeholder:text-secondary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand transition-all"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                  Nº da Chave
                </label>
                <input
                  type="text"
                  value={filters.key_number}
                  onChange={(e) =>
                    handleFilterChange("key_number", e.target.value)
                  }
                  placeholder="Ex: 14"
                  className="w-full h-10 px-3 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary placeholder:text-secondary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand transition-all"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                  Nome da Sala
                </label>
                <input
                  type="text"
                  value={filters.room_name}
                  onChange={(e) =>
                    handleFilterChange("room_name", e.target.value)
                  }
                  placeholder="Ex: Consultório 1"
                  className="w-full h-10 px-3 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary placeholder:text-secondary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand transition-all"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                  Possui Cópia
                </label>
                <CustomSelect
                  options={HAS_COPY_OPTIONS}
                  value={filters.has_copy === "ALL" ? "" : filters.has_copy}
                  placeholder="Cópia: Todos"
                  onChange={(val: string) =>
                    handleFilterChange(
                      "has_copy",
                      (val || "ALL") as HasCopyFilter
                    )
                  }
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                  Setor
                </label>
                <CustomSelect
                  searchable
                  disabled={loadingDepartments}
                  options={departmentFilterOptions}
                  value={filters.department_public_id}
                  placeholder={
                    loadingDepartments ? "Carregando setores..." : "Todos os Setores"
                  }
                  onChange={handleFilterDepartmentChange}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                  Subsetor
                </label>
                <CustomSelect
                  searchable
                  disabled={
                    !filters.department_public_id?.trim() ||
                    loadingSubdepartments ||
                    subdepartmentOptions.length === 0
                  }
                  options={subdepartmentFilterOptions}
                  value={
                    filters.department_public_id?.trim()
                      ? filters.subdepartment_public_id
                      : ""
                  }
                  placeholder={
                    !filters.department_public_id?.trim()
                      ? "Selecione um setor primeiro"
                      : loadingSubdepartments
                      ? "Carregando subsetores..."
                      : subdepartmentOptions.length === 0
                      ? "Setor sem subsetores"
                      : "Todos os Subsetores"
                  }
                  onChange={(val: string) =>
                    handleFilterChange("subdepartment_public_id", val)
                  }
                />
              </div>

              <div>
                <CustomDatePicker
                  label="Criado a partir de"
                  value={filters.created_at}
                  onChange={(val) => handleFilterChange("created_at", val)}
                  placeholder="Selecione a data inicial..."
                />
              </div>

              <div>
                <CustomDatePicker
                  label="Criado até"
                  value={filters.created_at_end}
                  onChange={(val) => handleFilterChange("created_at_end", val)}
                  placeholder="Selecione a data final..."
                />
              </div>
            </div>
          )}

          {/* Barra de Ação em Lote quando há seleção */}
          {selectedIds.length > 0 && (
            <div className="pt-3 border-t border-borderSubtle flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-primary">
                {selectedIds.length}{" "}
                {selectedIds.length === 1
                  ? "chave selecionada"
                  : "chaves selecionadas"}
              </span>

              <div className="flex items-center gap-2">
                <PermissionGate permission="keys.view">
                  <button
                    type="button"
                    onClick={handleOpenBatchLabelsModal}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-badge-bg text-badge-text font-semibold border border-brand/30 hover:opacity-90 transition cursor-pointer"
                  >
                    <LuPrinter className="w-3.5 h-3.5" />
                    Imprimir etiquetas
                  </button>
                </PermissionGate>

                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="px-3 py-1.5 rounded-lg bg-subtle text-secondary hover:text-primary border border-borderSubtle transition cursor-pointer"
                >
                  Desmarcar
                </button>

                <PermissionGate permission="keys.delete">
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-50 transition cursor-pointer"
                  >
                    <LuTrash2 className="w-3.5 h-3.5" />
                    Excluir selecionadas
                  </button>
                </PermissionGate>
              </div>
            </div>
          )}
        </div>

        {/* Componente de Tabela + Paginação */}
        <KeysTable
          keys={keys}
          statuses={statuses}
          isLoading={loading}
          submitting={submitting}
          selectedIds={selectedIds}
          onSelectAll={handleSelectAll}
          onSelectOne={handleSelectOne}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
          onOpenQrModal={handleOpenQrModal}
          onOpenEditModal={handleOpenEditModal}
          onDeleteKey={handleRequestDeleteKey}
          currentPage={currentPage || page}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={(nextPage) => setCurrentPage(nextPage)}
          onItemsPerPageChange={handleItemsPerPageChange}
          isAllSelected={Boolean(filters.all)}
        />
      </main>

      {/* Modal Etiqueta Individual */}
      <PermissionGate permission="keys.view">
        {qrModalOpen && selectedKey && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-surface border border-borderSubtle rounded-2xl max-w-2xl w-full shadow-xl overflow-hidden text-primary">
              <div className="no-print px-5 py-4 border-b border-borderSubtle flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-primary">
                    Etiqueta da Chave
                  </h3>
                  <p className="text-xs text-secondary font-mono mt-0.5">
                    Código: {selectedKey.identifier_code}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseQrModal}
                  className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle cursor-pointer"
                >
                  <LuX className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {loadingQrCode ? (
                  <div className="h-40 flex items-center justify-center text-xs text-secondary">
                    Carregando dados da etiqueta...
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-4 bg-subtle rounded-xl border border-borderSubtle px-4">
                    <KeyLabelSingleView keyItem={selectedKey} />
                  </div>
                )}
              </div>

              <div className="no-print px-5 py-3.5 border-t border-borderSubtle bg-subtle/50 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-secondary">
                  <span>Folha A4:</span>
                  <span className="px-2.5 py-1 rounded-md border bg-badge-bg border-brand/30 text-badge-text font-semibold">
                    Retrato (20/folha)
                  </span>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={isPrinting || loadingQrCode}
                    onClick={() => triggerPrintSheets([selectedKey], "portrait")}
                    className="inline-flex items-center justify-center gap-1.5 bg-hef-gradient hover:opacity-95 disabled:opacity-50 text-white font-bold px-3.5 py-2 rounded-xl shadow-xs transition cursor-pointer"
                  >
                    <LuPrinter className="w-3.5 h-3.5" />
                    {isPrinting ? "Preparando..." : "Imprimir Etiqueta"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseQrModal}
                    className="px-3.5 py-2 font-semibold text-secondary hover:text-primary bg-surface border border-borderSubtle rounded-xl transition cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </PermissionGate>

      {/* Modal Etiquetas Selecionadas */}
      <PermissionGate permission="keys.view">
        {batchLabelsModalOpen && batchPrintableKeys.length > 0 && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-surface border border-borderSubtle rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-xl overflow-hidden text-primary">
              <div className="no-print px-5 py-4 border-b border-borderSubtle flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-primary">
                    Etiquetas Selecionadas ({batchPrintableKeys.length})
                  </h3>
                  <p className="text-xs text-secondary mt-0.5">
                    {isMultiSelection
                      ? "Pré-visualização em folha A4 (88mm × 23mm · borda tracejada)"
                      : "Pré-visualização individual da etiqueta selecionada"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseBatchLabelsModal}
                  className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle cursor-pointer"
                >
                  <LuX className="w-4 h-4" />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-5">
                {loadingBatchQrCode ? (
                  <div className="h-44 flex items-center justify-center text-xs text-secondary">
                    Carregando QR Codes das etiquetas selecionadas...
                  </div>
                ) : isMultiSelection ? (
                  <div className="p-4 sm:p-6 bg-subtle rounded-xl border border-borderSubtle flex flex-col items-center gap-6">
                    <div className="w-full max-w-190 bg-white border border-slate-300 p-4 sm:p-6 shadow-xs overflow-x-auto">
                      <PrintableA4Sheets
                        keys={batchPrintableKeys}
                        orientation="portrait"
                        className="a4-preview-mode"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 bg-subtle rounded-xl border border-borderSubtle px-4">
                    <KeyLabelSingleView keyItem={batchPrintableKeys[0]} />
                  </div>
                )}
              </div>

              <div className="no-print px-5 py-3.5 border-t border-borderSubtle bg-subtle/50 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-secondary">
                  <span>Orientação A4:</span>
                  <span className="px-2.5 py-1 rounded-md border bg-badge-bg border-brand/30 text-badge-text font-semibold">
                    Retrato (20/folha)
                  </span>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={isPrinting || loadingBatchQrCode}
                    onClick={() =>
                      triggerPrintSheets(batchPrintableKeys, "portrait")
                    }
                    className="inline-flex items-center justify-center gap-1.5 bg-hef-gradient hover:opacity-95 disabled:opacity-50 text-white font-bold px-3.5 py-2 rounded-xl shadow-xs transition cursor-pointer"
                  >
                    <LuPrinter className="w-3.5 h-3.5" />
                    {isPrinting
                      ? "Preparando..."
                      : isMultiSelection
                      ? "Imprimir Todas"
                      : "Imprimir Etiqueta"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseBatchLabelsModal}
                    className="px-3.5 py-2 font-semibold text-secondary hover:text-primary bg-surface border border-borderSubtle rounded-xl transition cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </PermissionGate>

      {/* Modal Cadastro / Edição */}
      <KeyFormModal
        isOpen={formModalOpen}
        onClose={handleCloseFormModal}
        editingKey={editingKey}
        formData={normalizedKeyFormData}
        formErrors={formErrors}
        blockOptions={blockOptions}
        floorOptions={modalFloorOptions}
        departmentOptions={departmentOptions}
        subdepartmentOptions={subdepartmentOptions}
        statusOptions={statusOptions}
        loadingDepartments={loadingDepartments}
        loadingSubdepartments={loadingSubdepartments}
        submitting={submitting}
        loadingDetail={loadingDetail}
        error={error}
        onFieldChange={handleKeyModalFieldChange}
        onCreateSubmit={handleSubmitForm}
        onUpdateSubmit={handleSubmitForm}
        disableFloor={!isFloorFormEnabled}
        hasFloors={isFloorFormEnabled}
      />

      {/* Modal Universal de Confirmação e Alertas */}
      <DialogModal {...dialog.dialogProps} />

      {/* Portal de Impressão */}
      <PermissionGate permission="keys.view">
        {isMounted &&
          printQueueKeys.length > 0 &&
          createPortal(
            <div data-print-portal="true" className="print-only">
              <PrintableA4Sheets
                keys={printQueueKeys}
                orientation={printOrientation}
              />
            </div>,
            document.body
          )}
      </PermissionGate>
    </div>
  );
}
