"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchKeyBoardRequest,
  fetchKeyMovementsRequest,
} from "@/store/slices/keyMovementSlice";
import {
  fetchUserDetailRequest,
  fetchUserOnlyRequest,
  fetchUserQrcodeRequest,
  fetchUsersRequest,
  fetchUserStatsRequest,
  setSelectedUser,
} from "@/store/slices/userSlice";
import {
  CreateRequesterInput,
  SyncSsoSummary,
  UpdateUserInput,
  userService,
} from "@/services/userService";
import { KeyMovementItem } from "@/types/keyMovement";
import { SelectOption } from "@/types/shared";
import { SelectedUserItem, UserItem, UserListParams } from "@/types/user";

export interface ActiveKeyBadge {
  identifierCode: string;
  roomName?: string;
  checkoutTime?: string | null;
}

export interface CollaboratorRowItem {
  id: string;
  publicId?: string;
  registrationNumber: string;
  name: string;
  userType: "requester" | "system_user" | string;
  statusName?: string | null;
  departmentPublicId?: string | null;
  departmentName?: string | null;
  jobPublicId?: string | null;
  jobTitle?: string | null;
  documentNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  role?: "operator" | "admin" | string | null;
  activeKeys: ActiveKeyBadge[];
}

export type CollaboratorSortField =
  | "registrationNumber"
  | "name"
  | "departmentName"
  | "jobTitle"
  | "userType"
  | "activeKeysCount";

export type SortDirection = "asc" | "desc";

function normalizeSearchText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function isMovementOpen(mov: KeyMovementItem): boolean {
  if (mov.checkin_time) return false;
  const st = String(mov.status_name ?? "")
    .trim()
    .toLowerCase();
  return st !== "closed" && st !== "devolvido" && st !== "finalizado";
}

export function useCollaborators() {
  const dispatch = useAppDispatch();

  const movementsState = useAppSelector((state) => state.keyMovements);
  const usersState = useAppSelector((state) => state.users);
  const { jobs } = useAppSelector((state) => state.common);

  // Seleção em lote
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Filtros
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [keyStatusFilter, setKeyStatusFilter] = useState<string>("");
  const [userTypeFilter, setUserTypeFilter] = useState<string>("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("");
  const [registrationFilter, setRegistrationFilter] = useState<string>("");
  const [jobTitleFilter, setJobTitleFilter] = useState<string>("");

  // Ordenação e Paginação
  const [sortField, setSortField] = useState<CollaboratorSortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(20);

  // Feedbacks e estados de mutação
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [lookingUpSso, setLookingUpSso] = useState<boolean>(false);
  const [syncingSso, setSyncingSso] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const initialKeyStatusDoneRef = useRef<boolean>(false);

  const refreshKeyStatus = useCallback(() => {
    dispatch(fetchKeyMovementsRequest({ page: 1, page_size: 100 }));
    dispatch(fetchKeyBoardRequest({ status_filter: "ALL" }));
  }, [dispatch]);

  const resolvedJobPublicId = useMemo<string | undefined>(() => {
    const cleanJob = jobTitleFilter.trim();
    if (!cleanJob) return undefined;
    const items = Array.isArray(jobs) ? jobs : [];
    const matched = items.find(
      (j) =>
        j.public_id === cleanJob ||
        j.name.trim().toLowerCase() === cleanJob.toLowerCase()
    );
    return matched?.public_id;
  }, [jobTitleFilter, jobs]);

  const buildUsersQueryParams = useCallback(
    (pageOverride?: number): UserListParams => {
      const combinedSearch = [searchQuery.trim(), registrationFilter.trim()]
        .filter(Boolean)
        .join(" ");

      return {
        page: pageOverride ?? currentPage,
        page_size: itemsPerPage,
        ...(combinedSearch ? { search: combinedSearch } : {}),
        ...(userTypeFilter ? { user_type: userTypeFilter } : {}),
        ...(resolvedJobPublicId ? { job_public_id: resolvedJobPublicId } : {}),
      };
    },
    [
      currentPage,
      itemsPerPage,
      searchQuery,
      registrationFilter,
      userTypeFilter,
      resolvedJobPublicId,
    ]
  );

  const fetchCurrentUsersPage = useCallback(
    (pageOverride?: number) => {
      dispatch(fetchUsersRequest(buildUsersQueryParams(pageOverride)));
    },
    [dispatch, buildUsersQueryParams]
  );

  const refreshAll = useCallback(async () => {
    dispatch(fetchUserStatsRequest());
    fetchCurrentUsersPage();
    refreshKeyStatus();
  }, [dispatch, fetchCurrentUsersPage, refreshKeyStatus]);

  const syncSsoUsers = useCallback(async (): Promise<SyncSsoSummary> => {
    setSyncingSso(true);
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const summary = await userService.syncFromSso();
      await refreshAll();
      return summary;
    } finally {
      setSyncingSso(false);
      setSubmitting(false);
    }
  }, [refreshAll]);

  // Carga inicial de KPIs e chaves
  useEffect(() => {
    if (initialKeyStatusDoneRef.current) return;
    initialKeyStatusDoneRef.current = true;

    dispatch(fetchUserStatsRequest());
    refreshKeyStatus();
  }, [dispatch, refreshKeyStatus]);

  // Busca paginada no backend com debounce para texto
  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchCurrentUsersPage();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [fetchCurrentUsersPage]);

  // Reseta para página 1 e limpa seleção quando filtros/tamanho mudam
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds([]);
  }, [
    searchQuery,
    keyStatusFilter,
    userTypeFilter,
    departmentFilter,
    registrationFilter,
    jobTitleFilter,
    itemsPerPage,
  ]);

  // Limpa seleção ao trocar de página ou ordenação
  useEffect(() => {
    setSelectedIds([]);
  }, [currentPage, sortField, sortDirection]);

  // Mapeia os usuários da página atual + chaves em uso
  const collaborators = useMemo<CollaboratorRowItem[]>(() => {
    const sourceUsers = Array.isArray(usersState?.users) ? usersState.users : [];
    const movements = Array.isArray(movementsState?.movements)
      ? movementsState.movements
      : [];
    const boardKeys = Array.isArray(movementsState?.boardKeys)
      ? movementsState.boardKeys
      : [];

    const openKeysByUserKey = new Map<string, ActiveKeyBadge[]>();

    const addOpenKey = (
      userKey: string | undefined | null,
      badge: ActiveKeyBadge
    ) => {
      const cleanKey = String(userKey ?? "").trim();
      if (!cleanKey) return;
      const list = openKeysByUserKey.get(cleanKey) ?? [];
      const exists = list.some(
        (item) => item.identifierCode === badge.identifierCode
      );
      if (!exists) {
        list.push(badge);
        openKeysByUserKey.set(cleanKey, list);
      }
    };

    for (const mov of movements) {
      if (!isMovementOpen(mov)) continue;
      const badge: ActiveKeyBadge = {
        identifierCode: mov.key?.identifier_code || "Chave",
        roomName: mov.key?.room_name || undefined,
        checkoutTime: mov.checkout_time || null,
      };
      addOpenKey(mov.requester_user?.public_id, badge);
      addOpenKey(mov.requester_user?.registration_number, badge);
    }

    for (const bk of boardKeys) {
      const activeMov = bk.active_movement;
      if (!bk.is_currently_picked && !activeMov) continue;
      const badge: ActiveKeyBadge = {
        identifierCode: bk.identifier_code,
        roomName: bk.room_name || undefined,
        checkoutTime: activeMov?.checkout_time || null,
      };
      addOpenKey(activeMov?.requester_public_id, badge);
      addOpenKey(activeMov?.requester_registration_number, badge);
    }

    const itemsMap = new Map<string, CollaboratorRowItem>();

    for (const u of sourceUsers) {
      const fullUser = u as Partial<UserItem>;
      const reg = String(fullUser.registration_number ?? "").trim();
      const mapId = fullUser.public_id || reg;
      if (!mapId) continue;

      const activeKeys = [
        ...(openKeysByUserKey.get(fullUser.public_id || "") ?? []),
        ...(openKeysByUserKey.get(reg) ?? []),
      ].filter(
        (badge, idx, arr) =>
          arr.findIndex((b) => b.identifierCode === badge.identifierCode) ===
          idx
      );

      itemsMap.set(mapId, {
        id: mapId,
        publicId: fullUser.public_id || undefined,
        registrationNumber: reg || "—",
        name: fullUser.name || "Colaborador",
        userType: fullUser.user_type || "requester",
        statusName: fullUser.status_name ?? null,
        departmentPublicId:
          fullUser.department_public_id ??
          fullUser.requester?.department_public_id ??
          null,
        departmentName:
          fullUser.department_name ?? fullUser.requester?.department_name ?? null,
        jobPublicId:
          fullUser.job_public_id ?? fullUser.requester?.job_public_id ?? null,
        jobTitle:
          fullUser.job_name ??
          fullUser.requester?.job_name ??
          fullUser.job_title ??
          fullUser.requester?.job_title ??
          null,
        documentNumber:
          fullUser.document_number ?? fullUser.requester?.document_number ?? null,
        phone: fullUser.phone ?? fullUser.requester?.phone ?? null,
        email: fullUser.email ?? fullUser.system_user?.email ?? null,
        role: fullUser.role ?? fullUser.system_user?.role ?? null,
        activeKeys,
      });
    }

    return Array.from(itemsMap.values());
  }, [
    usersState?.users,
    movementsState?.movements,
    movementsState?.boardKeys,
  ]);

  // Opções dinâmicas de setores
  const departmentOptions = useMemo<SelectOption[]>(() => {
    const uniqueDepts = new Set<string>();
    collaborators.forEach((c) => {
      if (c.departmentName?.trim()) {
        uniqueDepts.add(c.departmentName.trim());
      }
    });

    const sorted = Array.from(uniqueDepts)
      .sort((a, b) => a.localeCompare(b, "pt-BR"))
      .map((dept) => ({ value: dept, label: dept }));

    return [{ value: "", label: "Todos os Setores" }, ...sorted];
  }, [collaborators]);

  // KPIs (prioriza GET /users/stats do Redux)
  const stats = useMemo(() => {
    if (usersState?.stats) {
      return {
        total: usersState.stats.total_registered,
        withKeys: usersState.stats.with_active_keys,
        withoutKeys: usersState.stats.without_pending_keys,
        departmentsCount: usersState.stats.active_departments,
      };
    }

    const total = usersState?.pagination?.total_items ?? collaborators.length;
    const withKeys = collaborators.filter(
      (c) => c.activeKeys.length > 0
    ).length;
    const withoutKeys = Math.max(0, total - withKeys);
    const departmentsCount = Math.max(0, departmentOptions.length - 1);

    return { total, withKeys, withoutKeys, departmentsCount };
  }, [
    usersState?.stats,
    usersState?.pagination?.total_items,
    collaborators,
    departmentOptions,
  ]);

  // Refinamento local da página atual + ordenação
  const filteredCollaborators = useMemo(() => {
    const regQ = normalizeSearchText(registrationFilter);
    const jobQ = normalizeSearchText(jobTitleFilter);

    const filtered = collaborators.filter((item) => {
      if (keyStatusFilter === "WITH_KEYS" && item.activeKeys.length === 0) {
        return false;
      }
      if (keyStatusFilter === "WITHOUT_KEYS" && item.activeKeys.length > 0) {
        return false;
      }
      if (userTypeFilter && item.userType !== userTypeFilter) {
        return false;
      }
      if (departmentFilter && item.departmentName !== departmentFilter) {
        return false;
      }
      if (
        regQ &&
        !normalizeSearchText(item.registrationNumber).includes(regQ)
      ) {
        return false;
      }
      if (jobQ && !normalizeSearchText(item.jobTitle).includes(jobQ)) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let comparison = 0;

      if (sortField === "activeKeysCount") {
        comparison = a.activeKeys.length - b.activeKeys.length;
      } else {
        const valA = String(a[sortField] ?? "").toLowerCase();
        const valB = String(b[sortField] ?? "").toLowerCase();
        comparison = valA.localeCompare(valB, "pt-BR", { numeric: true });
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [
    collaborators,
    keyStatusFilter,
    userTypeFilter,
    departmentFilter,
    registrationFilter,
    jobTitleFilter,
    sortField,
    sortDirection,
  ]);

  // Metadados de paginação vindos da API (Redux)
  const totalItems =
    usersState?.pagination?.total_items ?? filteredCollaborators.length;
  const totalPages = Math.max(1, usersState?.pagination?.total_pages ?? 1);
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedCollaborators = filteredCollaborators;

  const activeAdvancedCount = useMemo(() => {
    let count = 0;
    if (registrationFilter.trim()) count += 1;
    if (jobTitleFilter.trim()) count += 1;
    return count;
  }, [registrationFilter, jobTitleFilter]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      keyStatusFilter ||
      userTypeFilter ||
      departmentFilter ||
      registrationFilter.trim() ||
      jobTitleFilter.trim()
  );

  const resetFilters = useCallback(() => {
    setSearchQuery("");
    setKeyStatusFilter("");
    setUserTypeFilter("");
    setDepartmentFilter("");
    setRegistrationFilter("");
    setJobTitleFilter("");
    setCurrentPage(1);
  }, []);

  const toggleSort = useCallback(
    (field: CollaboratorSortField) => {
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
    paginatedCollaborators.length > 0 &&
    paginatedCollaborators.every((c) => selectedIds.includes(c.id));

  const toggleSelectAllOnPage = useCallback(
    (checked: boolean) => {
      if (checked) {
        setSelectedIds(paginatedCollaborators.map((c) => c.id));
      } else {
        setSelectedIds([]);
      }
    },
    [paginatedCollaborators]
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

  const selectedCollaborators = useMemo(
    () => collaborators.filter((c) => selectedIds.includes(c.id)),
    [collaborators, selectedIds]
  );

  // Carregamento sob demanda para modais (QR Code, Detalhes, Edição, Etiqueta)
  const buildInitialSelectedFromRow = useCallback(
    (collab: CollaboratorRowItem): SelectedUserItem | null => {
      if (!collab.publicId) return null;
      const fromStore = usersState?.users?.find(
        (u) => u.public_id === collab.publicId
      );
      if (fromStore) {
        return { ...(fromStore as Partial<UserItem>) } as SelectedUserItem;
      }
      return {
        public_id: collab.publicId,
        registration_number:
          collab.registrationNumber === "—" ? null : collab.registrationNumber,
        name: collab.name,
        user_type:
          collab.userType === "system_user" ? "system_user" : "requester",
        status_name: collab.statusName ?? null,
        job_name: collab.jobTitle ?? null,
        department_name: collab.departmentName ?? null,
        document_number: collab.documentNumber ?? null,
        phone: collab.phone ?? null,
        email: collab.email ?? null,
        role: collab.role ?? null,
      };
    },
    [usersState?.users]
  );

  const openCollaboratorQrCode = useCallback(
    (collab: CollaboratorRowItem | UserItem) => {
      const isRowItem = "publicId" in collab || "registrationNumber" in collab;

      if (isRowItem) {
        const row = collab as CollaboratorRowItem;
        const publicId = row.publicId?.trim();
        if (!publicId) return;

        const initial = buildInitialSelectedFromRow(row);
        if (initial) {
          dispatch(setSelectedUser(initial));
        }
        dispatch(fetchUserQrcodeRequest(publicId));
        return;
      }

      const user = collab as UserItem;
      const publicId = user.public_id?.trim();
      if (!publicId) return;

      dispatch(
        setSelectedUser({
          public_id: user.public_id,
          registration_number: user.registration_number ?? null,
          name: user.name,
          user_type:
            user.user_type === "system_user" ? "system_user" : "requester",
          status_name: user.status_name ?? null,
          job_name:
            user.job_name ??
            user.requester?.job_name ??
            user.job_title ??
            user.requester?.job_title ??
            null,
          department_name:
            user.department_name ?? user.requester?.department_name ?? null,
          document_number:
            user.document_number ?? user.requester?.document_number ?? null,
          phone: user.phone ?? user.requester?.phone ?? null,
          email: user.email ?? user.system_user?.email ?? null,
          role: user.role ?? user.system_user?.role ?? null,
        })
      );
      dispatch(fetchUserQrcodeRequest(publicId));
    },
    [buildInitialSelectedFromRow, dispatch]
  );

  const openCollaboratorDetail = useCallback(
    (collab: CollaboratorRowItem) => {
      const publicId = collab.publicId?.trim();
      if (!publicId) return;
      const initial = buildInitialSelectedFromRow(collab);
      if (initial) {
        dispatch(setSelectedUser(initial));
      }
      dispatch(fetchUserDetailRequest(publicId));
    },
    [buildInitialSelectedFromRow, dispatch]
  );

  const openCollaboratorEdit = useCallback(
    (collab: CollaboratorRowItem) => {
      const publicId = collab.publicId?.trim();
      if (!publicId) return;
      const initial = buildInitialSelectedFromRow(collab);
      if (initial) {
        dispatch(setSelectedUser(initial));
      }
      dispatch(fetchUserOnlyRequest(publicId));
    },
    [buildInitialSelectedFromRow, dispatch]
  );

  const clearSelectedCollaborator = useCallback(() => {
    dispatch(setSelectedUser(null));
  }, [dispatch]);

  // Ações de API (Lookup SSO, Sync em lote, Create, Update, Delete)
  const lookupByRegistration = useCallback(
    async (registrationNumber: string): Promise<UserItem | null> => {
      const reg = registrationNumber.trim();
      if (!reg) return null;

      setLookingUpSso(true);
      try {
        const found = await userService.lookupByRegistration(reg);
        await refreshAll();
        return found;
      } finally {
        setLookingUpSso(false);
      }
    },
    [refreshAll]
  );

  const createCollaborator = useCallback(
    async (input: CreateRequesterInput): Promise<UserItem> => {
      setSubmitting(true);
      setErrorMessage(null);
      try {
        const created = await userService.create(input);
        setSuccessMessage(
          `Colaborador ${created.name} cadastrado com sucesso.`
        );
        await refreshAll();
        return created;
      } finally {
        setSubmitting(false);
      }
    },
    [refreshAll]
  );

  const updateCollaborator = useCallback(
    async (
      userPublicId: string,
      input: UpdateUserInput
    ): Promise<UserItem> => {
      setSubmitting(true);
      setErrorMessage(null);
      try {
        const updated = await userService.update(userPublicId, input);
        setSuccessMessage(
          `Colaborador ${updated.name} atualizado com sucesso.`
        );
        await refreshAll();
        return updated;
      } finally {
        setSubmitting(false);
      }
    },
    [refreshAll]
  );

  const deleteCollaborator = useCallback(
    async (collab: CollaboratorRowItem): Promise<boolean> => {
      if (!collab.publicId) return false;
      if (collab.activeKeys.length > 0) {
        setErrorMessage(
          `Não é possível remover ${collab.name} enquanto houver chave(s) em uso.`
        );
        return false;
      }

      setSubmitting(true);
      setErrorMessage(null);
      try {
        await userService.remove(collab.publicId);
        setSuccessMessage(`Colaborador ${collab.name} removido com sucesso.`);
        setSelectedIds((prev) => prev.filter((id) => id !== collab.id));
        await refreshAll();
        return true;
      } catch {
        setErrorMessage(
          "Erro ao remover colaborador. Verifique se há histórico de movimentações vinculado."
        );
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [refreshAll]
  );

  const deleteSelectedCollaborators = useCallback(async (): Promise<boolean> => {
    if (selectedCollaborators.length === 0) return false;

    const blocked = selectedCollaborators.filter(
      (c) => c.activeKeys.length > 0
    );
    if (blocked.length > 0) {
      setErrorMessage(
        "Desmarque os colaboradores que possuem chaves em uso antes de excluir em lote."
      );
      return false;
    }

    const deletable = selectedCollaborators.filter((c) => Boolean(c.publicId));
    if (deletable.length === 0) return false;

    setSubmitting(true);
    setErrorMessage(null);
    try {
      await Promise.all(
        deletable.map((item) => userService.remove(item.publicId!))
      );
      setSuccessMessage(
        `${deletable.length} ${
          deletable.length === 1
            ? "colaborador removido"
            : "colaboradores removidos"
        } com sucesso.`
      );
      setSelectedIds([]);
      await refreshAll();
      return true;
    } catch {
      setErrorMessage(
        "Alguns registros não puderam ser removidos por possuírem histórico vinculado."
      );
      return false;
    } finally {
      setSubmitting(false);
    }
  }, [selectedCollaborators, refreshAll]);

  const isLoading =
    Boolean(usersState?.loading) ||
    Boolean(movementsState?.loading) ||
    Boolean(movementsState?.boardLoading);

  return {
    // Dados e KPIs
    collaborators,
    filteredCollaborators,
    paginatedCollaborators,
    selectedCollaborator: usersState?.selectedUser ?? null,
    departmentOptions,
    stats,
    isLoading,
    loadingDetail: Boolean(usersState?.loadingDetail),
    loadingQrCode: Boolean(usersState?.loadingQrCode),
    statsLoading: Boolean(usersState?.statsLoading),
    submitting,
    lookingUpSso,
    syncingSso,

    // Feedbacks
    successMessage,
    setSuccessMessage,
    errorMessage,
    setErrorMessage,

    // Filtros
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
    selectedCollaborators,
    allOnPageSelected,
    toggleSelectAllOnPage,
    toggleSelectOne,

    // Modais sob demanda
    openCollaboratorQrCode,
    openCollaboratorDetail,
    openCollaboratorEdit,
    clearSelectedCollaborator,

    // Ações
    refreshAll,
    syncSsoUsers,
    lookupByRegistration,
    createCollaborator,
    updateCollaborator,
    deleteCollaborator,
    deleteSelectedCollaborators,
  };
}