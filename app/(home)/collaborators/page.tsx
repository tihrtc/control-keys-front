"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  LuUsers,
  LuSearch,
  LuPlus,
  LuFilter,
  LuKeyRound,
  LuUserCheck,
  LuBuilding2,
  LuRefreshCw,
  LuRotateCcw,
  LuX,
  LuTrash2,
  LuPrinter,
} from "react-icons/lu";
import {
  CustomSelect,
  CollaboratorsTable,
  CollaboratorQrModal,
  CollaboratorDetailsModal,
  CollaboratorFormModal,
  CollaboratorLabelPrintModal,
  DialogModal,
  Input,
} from "@/components";
import { PermissionGate } from "@/components/common/PermissionGate";
import {
  CollaboratorRowItem,
  CollaboratorSortField,
  SortDirection,
  useCollaborators,
} from "@/hooks/useCollaborators";
import { useDialogModal } from "@/hooks/useDialogModal";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchCommonJobsRequest } from "@/store/slices/commonSlice";
import { SelectOption } from "@/types/shared";

const KEY_STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "Situação: Todos" },
  { value: "WITH_KEYS", label: "Com chave em uso" },
  { value: "WITHOUT_KEYS", label: "Sem chave" },
];

const USER_TYPE_FILTER_OPTIONS: SelectOption[] = [
  { value: "", label: "Perfil: Todos" },
  { value: "requester", label: "Solicitante" },
  { value: "system_user", label: "Sistema (Operador/Admin)" },
];

const SORT_BY_OPTIONS: SelectOption[] = [
  { value: "name", label: "Nome" },
  { value: "registrationNumber", label: "Matrícula" },
  { value: "departmentName", label: "Setor" },
  { value: "jobTitle", label: "Cargo" },
  { value: "userType", label: "Perfil" },
  { value: "activeKeysCount", label: "Chaves em Uso" },
];

const SORT_ORDER_OPTIONS: SelectOption[] = [
  { value: "asc", label: "Crescente (ASC)" },
  { value: "desc", label: "Decrescente (DESC)" },
];

export default function CollaboratorsPage() {
  const dispatch = useAppDispatch();
  const { jobs, loadingJobs } = useAppSelector((state) => state.common);

  const {
    paginatedCollaborators,
    selectedCollaborator,
    departmentOptions,
    stats,
    isLoading,
    loadingQrCode,
    submitting,
    syncingSso,
    successMessage,
    setSuccessMessage,
    errorMessage,
    setErrorMessage,
    searchQuery,
    setSearchQuery,
    keyStatusFilter,
    setKeyStatusFilter,
    userTypeFilter,
    setUserTypeFilter,
    departmentFilter,
    setDepartmentFilter,
    registrationFilter,
    setRegistrationFilter,
    jobTitleFilter,
    setJobTitleFilter,
    activeAdvancedCount,
    hasActiveFilters,
    resetFilters,
    sortField,
    setSortField,
    sortDirection,
    setSortDirection,
    toggleSort,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    totalItems,
    totalPages,
    selectedIds,
    setSelectedIds,
    toggleSelectAllOnPage,
    toggleSelectOne,
    openCollaboratorQrCode,
    openCollaboratorDetail,
    openCollaboratorEdit,
    clearSelectedCollaborator,
    syncSsoUsers,
    lookupByRegistration,
    createCollaborator,
    updateCollaborator,
    deleteCollaborator,
    deleteSelectedCollaborators,
  } = useCollaborators();

  const dialog = useDialogModal();

  const [showAdvancedFilters, setShowAdvancedFilters] =
    useState<boolean>(false);

  // Modais
  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);
  const [qrFallbackCollaborator, setQrFallbackCollaborator] =
    useState<CollaboratorRowItem | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState<boolean>(false);
  const [detailsFallbackCollaborator, setDetailsFallbackCollaborator] =
    useState<CollaboratorRowItem | null>(null);
  const [formModalOpen, setFormModalOpen] = useState<boolean>(false);
  const [editingCollaborator, setEditingCollaborator] =
    useState<CollaboratorRowItem | null>(null);

  // Estado para Impressão de Etiqueta Térmica
  const [labelPrintOpen, setLabelPrintOpen] = useState<boolean>(false);
  const [labelPrintTarget, setLabelPrintTarget] =
    useState<CollaboratorRowItem | null>(null);

  const selectedCollaborators = useMemo(
    () => paginatedCollaborators.filter((c) => selectedIds.includes(c.id)),
    [paginatedCollaborators, selectedIds]
  );

  useEffect(() => {
    if (!jobs || jobs.length === 0) {
      dispatch(fetchCommonJobsRequest());
    }
  }, [dispatch, jobs]);

  const jobFilterOptions = useMemo<SelectOption[]>(() => {
    const items = Array.isArray(jobs) ? jobs : [];
    const mapped = items.map((j) => ({
      value: j.name,
      label: j.name,
    }));
    return [{ value: "", label: "Todos os Cargos" }, ...mapped];
  }, [jobs]);

  const handleManualSync = () => {
    dialog.confirm({
      variant: "info",
      title: "Sincronizar base com SSO",
      description:
        "Deseja importar todos os novos colaboradores do diretório SSO para o banco local?",
      confirmLabel: "Sim, sincronizar",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        const result = await syncSsoUsers();
        dispatch(fetchCommonJobsRequest());
        setSuccessMessage(
          `Sincronização concluída: ${result.created} novos colaboradores importados (${result.total_sso} verificados no SSO).`
        );
      },
    });
  };

  const handleSortOrderChange = useCallback(
    (nextOrder: string) => {
      if (!nextOrder || nextOrder === sortDirection) return;
      setSortDirection(nextOrder as SortDirection);
    },
    [sortDirection, setSortDirection]
  );

  // Abre a impressão de etiqueta e garante que o QR Code Base64 seja carregado da API
  const handleOpenLabelPrint = useCallback(
    (collab: CollaboratorRowItem) => {
      setLabelPrintTarget(collab);
      setLabelPrintOpen(true);
      openCollaboratorQrCode(collab);
    },
    [openCollaboratorQrCode]
  );

  const handleCloseLabelPrint = useCallback(() => {
    setLabelPrintOpen(false);
    setLabelPrintTarget(null);
    if (!qrModalOpen && !detailsModalOpen && !formModalOpen) {
      clearSelectedCollaborator();
    }
  }, [clearSelectedCollaborator, detailsModalOpen, formModalOpen, qrModalOpen]);

  const handleOpenQrModal = useCallback(
    (collab: CollaboratorRowItem) => {
      setQrFallbackCollaborator(collab);
      setQrModalOpen(true);
      openCollaboratorQrCode(collab);
    },
    [openCollaboratorQrCode]
  );

  const handleCloseQrModal = useCallback(() => {
    setQrModalOpen(false);
    setQrFallbackCollaborator(null);
    if (!detailsModalOpen && !formModalOpen && !labelPrintOpen) {
      clearSelectedCollaborator();
    }
  }, [
    clearSelectedCollaborator,
    detailsModalOpen,
    formModalOpen,
    labelPrintOpen,
  ]);

  const handleOpenDetailsModal = useCallback(
    (collab: CollaboratorRowItem) => {
      setDetailsFallbackCollaborator(collab);
      setDetailsModalOpen(true);
      openCollaboratorDetail(collab);
    },
    [openCollaboratorDetail]
  );

  const handleCloseDetailsModal = useCallback(() => {
    setDetailsModalOpen(false);
    setDetailsFallbackCollaborator(null);
    if (!qrModalOpen && !formModalOpen && !labelPrintOpen) {
      clearSelectedCollaborator();
    }
  }, [clearSelectedCollaborator, formModalOpen, labelPrintOpen, qrModalOpen]);

  const handleOpenCreateModal = () => {
    setEditingCollaborator(null);
    clearSelectedCollaborator();
    setFormModalOpen(true);
  };

  const handleOpenEditModal = useCallback(
    (collab: CollaboratorRowItem) => {
      setEditingCollaborator(collab);
      setFormModalOpen(true);
      openCollaboratorEdit(collab);
    },
    [openCollaboratorEdit]
  );

  const handleCloseFormModal = useCallback(() => {
    setFormModalOpen(false);
    setEditingCollaborator(null);
    if (!qrModalOpen && !detailsModalOpen && !labelPrintOpen) {
      clearSelectedCollaborator();
    }
  }, [
    clearSelectedCollaborator,
    detailsModalOpen,
    labelPrintOpen,
    qrModalOpen,
  ]);

  // Intercepta a criação para oferecer/abrir a impressão de etiqueta imediatamente após cadastrar
  const handleCreateCollaborator = useCallback(
    async (
      payload: Parameters<typeof createCollaborator>[0]
    ) => {
      const created = await createCollaborator(payload);
      if (created) {
        const createdTarget = created as unknown as CollaboratorRowItem;
        setLabelPrintTarget(createdTarget);
        setLabelPrintOpen(true);
        openCollaboratorQrCode(createdTarget);
      }
      return created;
    },
    [createCollaborator, openCollaboratorQrCode]
  );

  // Exclusão individual via DialogModal
  const handleConfirmDelete = useCallback(
    (collab: CollaboratorRowItem) => {
      if (collab.activeKeys.length > 0) {
        const keysList = collab.activeKeys
          .map((k) => k.identifierCode)
          .join(", ");

        dialog.alertWarning({
          title: "Colaborador com chave em uso",
          description: (
            <>
              Não é possível remover{" "}
              <strong className="text-primary font-semibold">
                {collab.name}
              </strong>{" "}
              enquanto houver chave(s) em posse:{" "}
              <strong className="text-primary font-semibold">{keysList}</strong>
              . Registre a devolução antes de excluir.
            </>
          ),
          confirmLabel: "Entendi",
        });
        return;
      }

      dialog.confirmDanger({
        title: "Remover colaborador",
        description: (
          <>
            Deseja realmente remover o colaborador{" "}
            <strong className="text-primary font-semibold">
              {collab.name}
            </strong>
            {collab.registrationNumber && collab.registrationNumber !== "—" ? (
              <>
                {" "}
                (Mat.{" "}
                <strong className="text-primary font-semibold">
                  {collab.registrationNumber}
                </strong>
                )
              </>
            ) : null}
            ? Esta ação não poderá ser desfeita.
          </>
        ),
        confirmLabel: "Sim, remover",
        cancelLabel: "Cancelar",
        onConfirm: async () => {
          const ok = await deleteCollaborator(collab);
          if (!ok) {
            throw new Error(
              "Erro ao remover colaborador. Verifique se há histórico de movimentações vinculado."
            );
          }
        },
      });
    },
    [dialog, deleteCollaborator]
  );

  // Exclusão em lote via DialogModal
  const handleConfirmBatchDelete = useCallback(() => {
    if (selectedIds.length === 0) return;

    const blocked = selectedCollaborators.filter(
      (c) => c.activeKeys.length > 0
    );

    if (blocked.length > 0) {
      const names = blocked.map((c) => c.name).join(", ");
      dialog.alertWarning({
        title: "Exclusão em lote bloqueada",
        description: (
          <>
            Desmarque os colaboradores que possuem chaves em uso antes de
            excluir:{" "}
            <strong className="text-primary font-semibold">{names}</strong>.
          </>
        ),
        confirmLabel: "Entendi",
      });
      return;
    }

    const count = selectedIds.length;

    dialog.confirmDanger({
      title:
        count === 1
          ? "Remover colaborador selecionado"
          : "Remover colaboradores selecionados",
      description: (
        <>
          Deseja realmente remover{" "}
          <strong className="text-primary font-semibold">
            {count}{" "}
            {count === 1
              ? "colaborador selecionado"
              : "colaboradores selecionados"}
          </strong>
          ? Esta ação não poderá ser desfeita.
        </>
      ),
      confirmLabel: count === 1 ? "Sim, remover" : `Remover (${count})`,
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        const ok = await deleteSelectedCollaborators();
        if (!ok) {
          throw new Error(
            "Alguns registros não puderam ser removidos por possuírem histórico vinculado."
          );
        }
      },
    });
  }, [
    selectedIds.length,
    selectedCollaborators,
    dialog,
    deleteSelectedCollaborators,
  ]);

  const activeQrTarget = qrModalOpen
    ? selectedCollaborator ?? qrFallbackCollaborator
    : null;

  const activeDetailsTarget = detailsModalOpen
    ? selectedCollaborator ?? detailsFallbackCollaborator
    : null;

  const activeEditingTarget = formModalOpen
    ? editingCollaborator
      ? (selectedCollaborator as unknown as CollaboratorRowItem | null) ??
        editingCollaborator
      : null
    : null;

  const activeLabelTarget = labelPrintOpen
    ? selectedCollaborator ?? labelPrintTarget
    : null;

  return (
    <div className="min-h-screen bg-app text-primary transition-colors">
      <main className="max-w-360 mx-auto p-4 lg:p-6 space-y-5">
        {/* Cabeçalho da Página */}
        <div className="bg-surface border border-borderSubtle rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-badge-bg text-badge-text border border-brand/20">
              <LuUsers className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-primary">Colaboradores</h1>
              <p className="text-xs text-secondary mt-0.5">
                Cadastro, situação de chaves em posse e QR Code de identificação
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <PermissionGate permission="collaborators.sync">
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isLoading || syncingSso}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-subtle hover:bg-badge-bg text-primary border border-borderSubtle transition cursor-pointer disabled:opacity-50"
              >
                <LuRefreshCw
                  className={`w-3.5 h-3.5 ${
                    isLoading || syncingSso ? "animate-spin" : ""
                  }`}
                />
                {syncingSso ? "Sincronizando..." : "Sincronizar"}
              </button>
            </PermissionGate>

            <PermissionGate permission="collaborators.create">
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-hef-gradient text-white shadow-xs hover:opacity-95 transition cursor-pointer"
              >
                <LuPlus className="w-4 h-4" />
                Novo Colaborador
              </button>
            </PermissionGate>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Total Cadastrados</p>
              <p className="text-xl font-bold text-primary mt-0.5">
                {stats.total}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-badge-bg text-badge-text">
              <LuUsers className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Com Chave em Uso</p>
              <p className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                {stats.withKeys}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <LuKeyRound className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Sem Pendências</p>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {stats.withoutKeys}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <LuUserCheck className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Setores Ativos</p>
              <p className="text-xl font-bold text-primary mt-0.5">
                {stats.departmentsCount}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-subtle text-secondary">
              <LuBuilding2 className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Feedbacks */}
        {successMessage && (
          <div className="px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
            <span>{successMessage}</span>
            <button
              type="button"
              onClick={() => setSuccessMessage(null)}
              className="p-1 hover:opacity-75 cursor-pointer"
            >
              <LuX className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center justify-between gap-2">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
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
              <Input
                type="text"
                hasIcon
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nome, matrícula, CPF, setor ou chave..."
                className="pr-8"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary hover:text-primary cursor-pointer"
                >
                  <LuX className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                options={KEY_STATUS_OPTIONS}
                value={keyStatusFilter}
                onChange={setKeyStatusFilter}
                placeholder="Situação"
              />
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                options={USER_TYPE_FILTER_OPTIONS}
                value={userTypeFilter}
                onChange={setUserTypeFilter}
                placeholder="Perfil"
              />
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                searchable
                options={departmentOptions}
                value={departmentFilter}
                onChange={setDepartmentFilter}
                placeholder="Setor"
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
                  onClick={resetFilters}
                  title="Limpar filtros"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle hover:bg-rose-500/10 text-secondary hover:text-rose-500 border border-borderSubtle transition cursor-pointer"
                >
                  <LuRotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {showAdvancedFilters && (
            <div className="pt-3 border-t border-borderSubtle grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                  Matrícula Exata / Parcial
                </label>
                <Input
                  type="text"
                  value={registrationFilter}
                  onChange={(e) => setRegistrationFilter(e.target.value)}
                  placeholder="Ex: 1200052"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                  Cargo / Função
                </label>
                <CustomSelect
                  searchable
                  options={jobFilterOptions}
                  value={jobTitleFilter}
                  disabled={loadingJobs}
                  onChange={setJobTitleFilter}
                  placeholder={
                    loadingJobs ? "Carregando cargos..." : "Todos os Cargos"
                  }
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                  Ordenar por
                </label>
                <CustomSelect
                  options={SORT_BY_OPTIONS}
                  value={sortField}
                  onChange={(val) => setSortField(val as CollaboratorSortField)}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                  Ordem
                </label>
                <CustomSelect
                  options={SORT_ORDER_OPTIONS}
                  value={sortDirection}
                  onChange={handleSortOrderChange}
                />
              </div>
            </div>
          )}

          {selectedIds.length > 0 && (
            <div className="pt-3 border-t border-borderSubtle flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-primary">
                {selectedIds.length}{" "}
                {selectedIds.length === 1
                  ? "colaborador selecionado"
                  : "colaboradores selecionados"}
              </span>

              <div className="flex items-center gap-2">
                {selectedIds.length === 1 && selectedCollaborators[0] && (
                  <PermissionGate permission="collaborators.view">
                    <button
                      type="button"
                      onClick={() => handleOpenLabelPrint(selectedCollaborators[0])}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-badge-bg text-badge-text border border-brand/30 font-semibold hover:opacity-90 cursor-pointer"
                    >
                      <LuPrinter className="w-3.5 h-3.5" />
                      Imprimir Etiqueta
                    </button>
                  </PermissionGate>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-3 py-1.5 rounded-lg bg-subtle text-secondary hover:text-primary border border-borderSubtle cursor-pointer"
                >
                  Desmarcar
                </button>

                <PermissionGate permission="collaborators.delete">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmBatchDelete}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                  >
                    <LuTrash2 className="w-3.5 h-3.5" />
                    Excluir Selecionados
                  </button>
                </PermissionGate>
              </div>
            </div>
          )}
        </div>

        {/* Tabela de Colaboradores */}
        <CollaboratorsTable
          collaborators={paginatedCollaborators}
          isLoading={isLoading}
          submitting={submitting}
          selectedIds={selectedIds}
          onSelectAll={toggleSelectAllOnPage}
          onSelectOne={toggleSelectOne}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={toggleSort}
          onOpenQr={handleOpenQrModal}
          onPrintLabel={handleOpenLabelPrint}
          onViewDetails={handleOpenDetailsModal}
          onOpenEditModal={handleOpenEditModal}
          onDeleteCollaborator={handleConfirmDelete}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={setItemsPerPage}
        />
      </main>

      {/* Modais */}
      <PermissionGate permission="collaborators.view">
        <CollaboratorQrModal
          collaborator={activeQrTarget}
          loading={loadingQrCode}
          onClose={handleCloseQrModal}
        />
      </PermissionGate>

      <CollaboratorDetailsModal
        collaborator={activeDetailsTarget}
        onClose={handleCloseDetailsModal}
        onOpenQr={handleOpenQrModal}
      />

      <CollaboratorFormModal
        isOpen={formModalOpen}
        onClose={handleCloseFormModal}
        editingCollaborator={activeEditingTarget}
        onLookupSso={lookupByRegistration}
        onCreateSubmit={handleCreateCollaborator}
        onUpdateSubmit={updateCollaborator}
      />

      <PermissionGate permission="collaborators.view">
        <CollaboratorLabelPrintModal
          isOpen={labelPrintOpen}
          collaborator={activeLabelTarget}
          loading={loadingQrCode}
          onClose={handleCloseLabelPrint}
        />
      </PermissionGate>

      <DialogModal {...dialog.dialogProps} />
    </div>
  );
}
