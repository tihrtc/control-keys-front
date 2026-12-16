"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  clearBatchQrCodes,
  clearKeyFeedback,
  createKeyRequest,
  deleteKeyRequest,
  fetchKeyOnlyRequest,
  fetchKeyQrcodeRequest,
  fetchKeyQrcodesBatchRequest,
  fetchKeysRequest,
  fetchKeyStatsRequest,
  setSelectedKey,
  updateKeyRequest,
} from "@/store/slices/keySlice";
import {
  clearCommonFloors,
  fetchAllCommonLookupsRequest,
  fetchCommonFloorsRequest,
} from "@/store/slices/commonSlice";
import {
  CreateKeyPayload,
  KeyFormData,
  KeyFormErrors,
  KeyItem,
  KeyListParams,
  KeyTableItem,
  SelectedKeyItem,
  UpdateKeyPayload,
} from "@/types/key";
import { SortDirection } from "@/types/shared";
import { ALL_ITEMS_PER_PAGE_VALUE } from "@/components";

export type HasCopyFilter = "ALL" | "true" | "false";

export interface SortRule {
  field: string;
  direction: SortDirection;
}

export interface KeySearchFilters {
  search: string;
  identifier_code: string;
  key_number: string;
  room_name: string;
  has_copy: HasCopyFilter;
  department_public_id: string;
  subdepartment_public_id: string;
  block_public_id: string;
  floor_public_id: string;
  status_public_id: string;
  created_at: string;
  created_at_end: string;
  all?: boolean;
}

export interface SelectOptionItem {
  value: string;
  label: string;
  code?: string | null;
  color?: string | null;
}

const DEFAULT_SORT_FIELD = "floor_name";
const DEFAULT_SORT_DIRECTION: SortDirection = "asc";

const INITIAL_FILTERS: KeySearchFilters = {
  search: "",
  identifier_code: "",
  key_number: "",
  room_name: "",
  has_copy: "ALL",
  department_public_id: "",
  subdepartment_public_id: "",
  block_public_id: "",
  floor_public_id: "",
  status_public_id: "",
  created_at: "",
  created_at_end: "",
  all: false,
};

const EMPTY_FORM: KeyFormData = {
  identifier_code: "",
  key_number: "",
  room_name: "",
  has_copy: false,
  block_id: "",
  floor_id: "",
  department_id: "",
  subdepartment_id: "",
  status_id: "",
  notes: "",
};

const FREE_TEXT_FILTER_FIELDS: ReadonlyArray<keyof KeySearchFilters> = [
  "search",
  "identifier_code",
  "key_number",
  "room_name",
  "department_public_id",
  "subdepartment_public_id",
];

function sanitizeSingleValue(value?: string | string[] | null): string {
  if (!value) return "";
  const first = Array.isArray(value) ? value[0] : String(value).split(",")[0];
  const cleaned = String(first ?? "").trim();
  return cleaned === "" || cleaned === "ALL" ? "" : cleaned;
}

function extractLookupPublicId(item: any): string {
  const raw = item?.public_id ?? item?.publicId ?? item?.value ?? item?.id ?? "";
  return String(raw).trim();
}

function extractLookupLabel(item: any): string {
  const raw = item?.nome ?? item?.name ?? item?.label ?? item?.code ?? "";
  return String(raw).trim();
}

function extractBlockHasFloors(item: any): boolean {
  if (typeof item?.has_floors === "boolean") return item.has_floors;
  if (typeof item?.block_has_floors === "boolean") return item.block_has_floors;
  return true;
}

function isAvailableStatusOption(opt: SelectOptionItem): boolean {
  const code = (opt.code || "").trim().toUpperCase();
  if (code === "AVAILABLE" || code === "DISPONIVEL") return true;

  const lower = opt.label
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return lower === "available" || lower === "disponivel";
}

function extractBlockCode(blockLabel?: string): string {
  if (!blockLabel) return "GER";
  const normalized = blockLabel
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();

  const blocoMatch = normalized.match(/\bBLOCO\s*([A-Z0-9]+)\b/);
  if (blocoMatch?.[1]) {
    return `B${blocoMatch[1]}`.slice(0, 4);
  }

  const cleaned = normalized.replace(/[^A-Z0-9]/g, "");
  return cleaned.slice(0, 3) || "GER";
}

function extractFloorCode(floorLabel?: string): string {
  if (!floorLabel) return "SEM";
  const normalized = floorLabel
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();

  if (normalized.startsWith("TER")) return "TER";

  const andarMatch = normalized.match(/\b(\d+)\s*[°º]?\s*ANDAR\b/);
  if (andarMatch?.[1]) {
    return `${andarMatch[1]}AND`;
  }

  const cleaned = normalized.replace(/[^A-Z0-9]/g, "");
  return cleaned.slice(0, 3) || "SEM";
}

function generateAutoIdentifierCode(
  blockLabel?: string,
  floorLabel?: string,
  keyNumber?: string,
  hasFloors = true
): string {
  const blockPart = extractBlockCode(blockLabel);
  const floorPart = hasFloors ? extractFloorCode(floorLabel) : "TER";
  const rawKeyNum = (keyNumber || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const numPart = rawKeyNum
    ? rawKeyNum.padStart(3, "0")
    : String(Math.floor(100 + Math.random() * 900));

  return `${blockPart}-${floorPart}-${numPart}`;
}

function getNextClavicularioNumber(
  allKeys: Array<KeyTableItem & Partial<KeyItem>>,
  blockPublicId?: string,
  floorPublicId?: string
): string {
  const scopedKeys = allKeys.filter((item) => {
    const matchBlock = blockPublicId
      ? item.block_public_id === blockPublicId
      : true;
    const matchFloor = floorPublicId
      ? item.floor_public_id === floorPublicId
      : true;
    return matchBlock && matchFloor;
  });

  const pool = scopedKeys.length > 0 ? scopedKeys : allKeys;

  let maxNum = 0;
  for (const item of pool) {
    const raw = (item.key_number || "").trim();
    if (!raw) continue;
    const digitsOnly = raw.replace(/\D+/g, "");
    if (!digitsOnly) continue;
    const parsed = Number.parseInt(digitsOnly, 10);
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }

  return String(maxNum + 1);
}

function resolveOptionValue(
  options: SelectOptionItem[],
  candidates: Array<string | number | null | undefined>,
  fallbackPublicId?: string | null
): string {
  for (const raw of candidates) {
    if (raw === null || raw === undefined) continue;
    const str = String(raw).trim();
    if (!str) continue;

    const exactMatch = options.find((opt) => opt.value === str);
    if (exactMatch) return exactMatch.value;

    const codeMatch = options.find(
      (opt) => opt.code && opt.code.toLowerCase() === str.toLowerCase()
    );
    if (codeMatch) return codeMatch.value;

    const labelMatch = options.find(
      (opt) => opt.label.toLowerCase() === str.toLowerCase()
    );
    if (labelMatch) return labelMatch.value;
  }

  return (fallbackPublicId || "").trim();
}

export function useKeys() {
  const dispatch = useAppDispatch();

  const keysState = useAppSelector((state) => state.keys);
  const commonState = useAppSelector((state) => state.common);

  const keys = Array.isArray(keysState?.keys) ? keysState.keys : [];
  const selectedKey = keysState?.selectedKey ?? null;
  const batchQrCodeItems = Array.isArray(keysState?.batchQrCodeItems)
    ? keysState.batchQrCodeItems
    : [];
  const page = Number(keysState?.page) || 1;
  const pageSize = Number(keysState?.pageSize) || 20;
  const totalItems = Number(keysState?.totalItems) || 0;
  const totalPages = Number(keysState?.totalPages) || 1;
  const loading = Boolean(keysState?.loading);
  const loadingDetail = Boolean(keysState?.loadingDetail);
  const loadingQrCode = Boolean(keysState?.loadingQrCode);
  const loadingBatchQrCode = Boolean(keysState?.loadingBatchQrCode);
  const loadingStats = Boolean(keysState?.loadingStats);
  const submitting = Boolean(keysState?.submitting);
  const error = keysState?.error ?? null;
  const successMessage = keysState?.successMessage ?? null;

  const backendStats = keysState?.stats;

  const blocks = Array.isArray(commonState?.blocks) ? commonState.blocks : [];
  const floors = Array.isArray(commonState?.floors) ? commonState.floors : [];
  const statuses = Array.isArray(commonState?.statuses)
    ? commonState.statuses
    : [];
  const loadingBlocks = Boolean(commonState?.loadingBlocks);
  const loadingFloors = Boolean(commonState?.loadingFloors);
  const loadingStatuses = Boolean(commonState?.loadingStatuses);
  const commonError = commonState?.error ?? null;

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(20);
  const [filters, setFilters] = useState<KeySearchFilters>(INITIAL_FILTERS);
  const [sortField, setSortField] = useState<string>(DEFAULT_SORT_FIELD);
  const [sortDirection, setSortDirection] = useState<SortDirection>(
    DEFAULT_SORT_DIRECTION
  );

  const [selectedPublicIds, setSelectedPublicIds] = useState<string[]>([]);

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<SelectedKeyItem | null>(null);

  const [formData, setFormData] = useState<KeyFormData>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<KeyFormErrors>({});

  const wasSubmittingFormRef = useRef(false);
  const syncedDetailIdRef = useRef<string | null>(null);
  const lastFetchedFormBlockRef = useRef<string | null>(null);

  useEffect(() => {
    dispatch(fetchAllCommonLookupsRequest({ statusEntity: "KEY" }));
    dispatch(fetchKeyStatsRequest());
  }, [dispatch]);

  const blockHasFloorsMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const b of blocks) {
      const id = extractLookupPublicId(b);
      if (id) {
        map.set(id, extractBlockHasFloors(b));
      }
    }
    return map;
  }, [blocks]);

  const currentBlockHasFloors = useMemo(() => {
    if (!formData.block_id) return true;
    return blockHasFloorsMap.get(formData.block_id) ?? true;
  }, [formData.block_id, blockHasFloorsMap]);

  const filterBlockHasFloors = useMemo(() => {
    const blockId = sanitizeSingleValue(filters.block_public_id);
    if (!blockId) return true;
    return blockHasFloorsMap.get(blockId) ?? true;
  }, [filters.block_public_id, blockHasFloorsMap]);

  const blockOptions = useMemo<SelectOptionItem[]>(
    () =>
      blocks
        .map((b) => ({
          value: extractLookupPublicId(b),
          label: extractLookupLabel(b),
        }))
        .filter((opt) => opt.value !== ""),
    [blocks]
  );

  const floorOptions = useMemo<SelectOptionItem[]>(
    () =>
      floors
        .map((f) => ({
          value: extractLookupPublicId(f),
          label: extractLookupLabel(f),
        }))
        .filter((opt) => opt.value !== ""),
    [floors]
  );

  const statusOptions = useMemo<SelectOptionItem[]>(
    () =>
      statuses
        .map((s) => ({
          value: extractLookupPublicId(s),
          label: extractLookupLabel(s),
          code: s?.code ?? null,
          color: s?.color ?? null,
        }))
        .filter((opt) => opt.value !== ""),
    [statuses]
  );

  const blockFilterOptions = useMemo<SelectOptionItem[]>(
    () => [{ value: "ALL", label: "Todos os blocos" }, ...blockOptions],
    [blockOptions]
  );

  const statusFilterOptions = useMemo<SelectOptionItem[]>(
    () => [{ value: "ALL", label: "Todos os status" }, ...statusOptions],
    [statusOptions]
  );

  const loadingLookups = loadingBlocks || loadingFloors || loadingStatuses;

  const sortRules = useMemo<SortRule[]>(
    () => [{ field: sortField, direction: sortDirection }],
    [sortField, sortDirection]
  );

  useEffect(() => {
    if (filters.all || itemsPerPage === ALL_ITEMS_PER_PAGE_VALUE) return;
    const numericPageSize = Number(pageSize);
    if (
      Number.isFinite(numericPageSize) &&
      numericPageSize > 0 &&
      numericPageSize <= 100
    ) {
      setItemsPerPage(numericPageSize);
    }
  }, [pageSize, filters.all, itemsPerPage]);

  useEffect(() => {
    setSelectedPublicIds([]);
  }, [currentPage, itemsPerPage, sortField, sortDirection, filters]);

  const buildQueryParams = useCallback(
    (overrideAll?: boolean): KeyListParams => {
      const fetchAll =
        overrideAll ??
        (Boolean(filters.all) || itemsPerPage === ALL_ITEMS_PER_PAGE_VALUE);

      const clampedPageSize = Math.min(
        100,
        Math.max(1, Number(itemsPerPage) || 20)
      );
      const clampedPage = Math.max(1, Number(currentPage) || 1);

      const queryParams: KeyListParams = {
        page: fetchAll ? 1 : clampedPage,
        page_size: fetchAll ? 10000 : clampedPageSize,
        sort_by: sortField,
        sort_order: sortDirection,
        ...(fetchAll ? { all: true } : {}),
      };

      const searchVal = sanitizeSingleValue(filters.search);
      if (searchVal) queryParams.search = searchVal;

      const codeVal = sanitizeSingleValue(filters.identifier_code);
      if (codeVal) queryParams.identifier_code = codeVal;

      const numVal = sanitizeSingleValue(filters.key_number);
      if (numVal) queryParams.key_number = numVal;

      const roomVal = sanitizeSingleValue(filters.room_name);
      if (roomVal) queryParams.room_name = roomVal;

      if (filters.has_copy === "true") {
        queryParams.has_copy = true;
      } else if (filters.has_copy === "false") {
        queryParams.has_copy = false;
      }

      const deptVal = sanitizeSingleValue(filters.department_public_id);
      if (deptVal) queryParams.department_public_id = deptVal;

      const subdeptVal = sanitizeSingleValue(filters.subdepartment_public_id);
      if (subdeptVal) queryParams.subdepartment_public_id = subdeptVal;

      const blockVal = sanitizeSingleValue(filters.block_public_id);
      if (blockVal) queryParams.block_public_id = blockVal;

      const floorVal = filterBlockHasFloors
        ? sanitizeSingleValue(filters.floor_public_id)
        : "";
      if (floorVal) queryParams.floor_public_id = floorVal;

      const statusVal = sanitizeSingleValue(filters.status_public_id);
      if (statusVal) queryParams.status_public_id = statusVal;

      const startVal = sanitizeSingleValue(filters.created_at);
      if (startVal) queryParams.created_at = startVal;

      const endVal = sanitizeSingleValue(filters.created_at_end);
      if (endVal) queryParams.created_at_end = endVal;

      return queryParams;
    },
    [
      currentPage,
      itemsPerPage,
      sortField,
      sortDirection,
      filters,
      filterBlockHasFloors,
    ]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch(fetchKeysRequest(buildQueryParams()));
    }, 300);

    return () => clearTimeout(timer);
  }, [dispatch, buildQueryParams]);

  const handleFetchAllKeys = useCallback(() => {
    setCurrentPage(1);
    setItemsPerPage(ALL_ITEMS_PER_PAGE_VALUE);
    setFilters((prev) => ({ ...prev, all: true }));
    dispatch(fetchKeysRequest(buildQueryParams(true)));
  }, [dispatch, buildQueryParams]);

  useEffect(() => {
    if (!successMessage && !error) return;
    if (formModalOpen && error) return;
    const timer = setTimeout(() => {
      dispatch(clearKeyFeedback());
    }, 4000);
    return () => clearTimeout(timer);
  }, [dispatch, successMessage, error, formModalOpen]);

  useEffect(() => {
    if (!formModalOpen) {
      wasSubmittingFormRef.current = false;
      return;
    }

    if (submitting) {
      wasSubmittingFormRef.current = true;
      return;
    }

    if (wasSubmittingFormRef.current) {
      wasSubmittingFormRef.current = false;
      if (!error) {
        setFormModalOpen(false);
        setEditingKey(null);
        setFormErrors({});
        dispatch(setSelectedKey(null));
      }
    }
  }, [formModalOpen, submitting, error, dispatch]);

  useEffect(() => {
    if (!formModalOpen) {
      lastFetchedFormBlockRef.current = null;
      return;
    }

    const blockId = (formData.block_id || "").trim();
    if (!blockId) {
      if (lastFetchedFormBlockRef.current !== "") {
        lastFetchedFormBlockRef.current = "";
        dispatch(clearCommonFloors());
      }
      return;
    }

    const hasFloors = blockHasFloorsMap.get(blockId) ?? true;
    if (!hasFloors) {
      if (lastFetchedFormBlockRef.current !== `NO_FLOORS:${blockId}`) {
        lastFetchedFormBlockRef.current = `NO_FLOORS:${blockId}`;
        dispatch(clearCommonFloors());
      }
      return;
    }

    if (lastFetchedFormBlockRef.current === blockId) return;
    lastFetchedFormBlockRef.current = blockId;
    dispatch(fetchCommonFloorsRequest({ block_public_id: blockId }));
  }, [formModalOpen, formData.block_id, blockHasFloorsMap, dispatch]);

  useEffect(() => {
    if (!formModalOpen || !editingKey || !selectedKey) {
      if (!formModalOpen) syncedDetailIdRef.current = null;
      return;
    }
    if (selectedKey.public_id !== editingKey.public_id) return;

    const detailSignature = `${selectedKey.public_id}:${selectedKey.updated_at ?? ""}`;
    if (syncedDetailIdRef.current === detailSignature) return;
    syncedDetailIdRef.current = detailSignature;

    const merged: SelectedKeyItem = {
      ...editingKey,
      ...selectedKey,
    };

    const resolvedBlock = resolveOptionValue(
      blockOptions,
      [merged.block_public_id, merged.block_name],
      merged.block_public_id
    );

    const blockHasFloors = resolvedBlock
      ? (blockHasFloorsMap.get(resolvedBlock) ?? true)
      : true;

    const resolvedFloor = blockHasFloors
      ? resolveOptionValue(
          floorOptions,
          [merged.floor_public_id, merged.floor_name],
          merged.floor_public_id
        )
      : "";

    const resolvedStatus = resolveOptionValue(
      statusOptions,
      [merged.status_public_id, merged.status_code, merged.status_name],
      merged.status_public_id
    );

    setEditingKey(merged);
    setFormData((prev) => ({
      ...prev,
      identifier_code: merged.identifier_code || prev.identifier_code,
      key_number: merged.key_number ?? prev.key_number,
      room_name: merged.room_name || prev.room_name,
      has_copy: Boolean(merged.has_copy),
      block_id: resolvedBlock || prev.block_id,
      floor_id: blockHasFloors ? resolvedFloor || prev.floor_id : "",
      department_id:
        (merged.department_public_id || "").trim() || prev.department_id,
      subdepartment_id:
        merged.subdepartment_public_id !== undefined
          ? (merged.subdepartment_public_id || "").trim()
          : prev.subdepartment_id,
      status_id: resolvedStatus || prev.status_id,
      notes: merged.notes ?? prev.notes,
    }));
  }, [
    formModalOpen,
    editingKey,
    selectedKey,
    blockOptions,
    floorOptions,
    statusOptions,
    blockHasFloorsMap,
  ]);

  useEffect(() => {
    if (!formModalOpen) return;

    setFormData((prev) => {
      let changed = false;
      const next = { ...prev };
      const blockHasFloors = next.block_id
        ? (blockHasFloorsMap.get(next.block_id) ?? true)
        : true;

      if (!editingKey) {
        if (!next.block_id && blockOptions.length > 0) {
          next.block_id = blockOptions[0].value;
          changed = true;
        }

        const effectiveHasFloors = next.block_id
          ? (blockHasFloorsMap.get(next.block_id) ?? true)
          : true;

        if (!effectiveHasFloors && next.floor_id) {
          next.floor_id = "";
          changed = true;
        } else if (
          effectiveHasFloors &&
          !next.floor_id &&
          floorOptions.length > 0
        ) {
          next.floor_id = floorOptions[0].value;
          changed = true;
        }

        if (!next.status_id && statusOptions.length > 0) {
          const defaultAvailable =
            statusOptions.find(isAvailableStatusOption)?.value ||
            statusOptions[0].value;
          next.status_id = defaultAvailable;
          changed = true;
        }

        if (changed) {
          const nextKeyNum =
            next.key_number ||
            getNextClavicularioNumber(keys, next.block_id, next.floor_id);
          const blockLabel =
            blockOptions.find((b) => b.value === next.block_id)?.label || "";
          const floorLabel =
            floorOptions.find((f) => f.value === next.floor_id)?.label || "";
          next.key_number = nextKeyNum;
          next.identifier_code = generateAutoIdentifierCode(
            blockLabel,
            floorLabel,
            nextKeyNum,
            effectiveHasFloors
          );
        }
      } else {
        if (!next.block_id && blockOptions.length > 0) {
          const resolved = resolveOptionValue(
            blockOptions,
            [editingKey.block_public_id, editingKey.block_name],
            editingKey.block_public_id
          );
          if (resolved) {
            next.block_id = resolved;
            changed = true;
          }
        }

        if (!blockHasFloors && next.floor_id) {
          next.floor_id = "";
          changed = true;
        } else if (
          blockHasFloors &&
          !next.floor_id &&
          floorOptions.length > 0
        ) {
          const resolved = resolveOptionValue(
            floorOptions,
            [editingKey.floor_public_id, editingKey.floor_name],
            editingKey.floor_public_id
          );
          if (resolved) {
            next.floor_id = resolved;
            changed = true;
          }
        }

        if (!next.status_id && statusOptions.length > 0) {
          const resolved = resolveOptionValue(
            statusOptions,
            [
              editingKey.status_public_id,
              editingKey.status_code,
              editingKey.status_name,
            ],
            editingKey.status_public_id
          );
          if (resolved) {
            next.status_id = resolved;
            changed = true;
          }
        }
      }

      return changed ? next : prev;
    });
  }, [
    formModalOpen,
    editingKey,
    blockOptions,
    floorOptions,
    statusOptions,
    blockHasFloorsMap,
    keys,
  ]);

  const stats = useMemo(() => {
    return {
      total: backendStats?.total ?? 0,
      available: backendStats?.available ?? 0,
      checkedOut: backendStats?.checked_out ?? 0,
      maintenance: backendStats?.maintenance ?? 0,
    };
  }, [backendStats]);

  const hasActiveFilters = useMemo(() => {
    return (
      Boolean(filters.all) ||
      Boolean(sanitizeSingleValue(filters.search)) ||
      Boolean(sanitizeSingleValue(filters.identifier_code)) ||
      Boolean(sanitizeSingleValue(filters.key_number)) ||
      Boolean(sanitizeSingleValue(filters.room_name)) ||
      filters.has_copy !== "ALL" ||
      Boolean(sanitizeSingleValue(filters.department_public_id)) ||
      Boolean(sanitizeSingleValue(filters.subdepartment_public_id)) ||
      Boolean(sanitizeSingleValue(filters.block_public_id)) ||
      Boolean(sanitizeSingleValue(filters.floor_public_id)) ||
      Boolean(sanitizeSingleValue(filters.status_public_id)) ||
      Boolean(sanitizeSingleValue(filters.created_at)) ||
      Boolean(sanitizeSingleValue(filters.created_at_end))
    );
  }, [filters]);

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        setSelectedPublicIds(keys.map((item) => item.public_id));
      } else {
        setSelectedPublicIds([]);
      }
    },
    [keys]
  );

  const handleSelectOne = useCallback((publicId: string, checked: boolean) => {
    setSelectedPublicIds((prev) => {
      if (checked) {
        return prev.includes(publicId) ? prev : [...prev, publicId];
      }
      return prev.filter((id) => id !== publicId);
    });
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedPublicIds([]);
  }, []);

  const handleFetchBatchQrCodes = useCallback(
    (overrideIds?: string[]) => {
      const targetIds = overrideIds ?? selectedPublicIds;
      if (targetIds.length === 0) return;
      dispatch(fetchKeyQrcodesBatchRequest(targetIds));
    },
    [dispatch, selectedPublicIds]
  );

  const handleClearBatchQrCodes = useCallback(() => {
    dispatch(clearBatchQrCodes());
  }, [dispatch]);

  const handleItemsPerPageChange = useCallback((newSize: number) => {
    const numericSize = Number(newSize);
    if (!Number.isFinite(numericSize) || numericSize === 0) return;

    if (numericSize === ALL_ITEMS_PER_PAGE_VALUE) {
      setCurrentPage(1);
      setItemsPerPage(ALL_ITEMS_PER_PAGE_VALUE);
      setFilters((prev) => ({ ...prev, all: true }));
      return;
    }

    if (numericSize < 0) return;
    setFilters((prev) => ({ ...prev, all: false }));
    setItemsPerPage(Math.min(100, Math.max(1, numericSize)));
    setCurrentPage(1);
  }, []);

  const handleSort = useCallback((field: string) => {
    setCurrentPage(1);
    setSortField((prevField) => {
      if (prevField === field) {
        setSortDirection((prevDir) => (prevDir === "asc" ? "desc" : "asc"));
        return prevField;
      }
      setSortDirection("asc");
      return field;
    });
  }, []);

  const handleRemoveSortRule = useCallback(
    (field: string) => {
      setCurrentPage(1);
      if (field === sortField) {
        setSortField(DEFAULT_SORT_FIELD);
        setSortDirection(DEFAULT_SORT_DIRECTION);
      }
    },
    [sortField]
  );

  const handleFilterChange = useCallback(
    <K extends keyof KeySearchFilters>(field: K, value: KeySearchFilters[K]) => {
      setCurrentPage(1);

      if (field === "block_public_id") {
        const nextBlock = sanitizeSingleValue(value as string);
        const nextHasFloors = nextBlock
          ? (blockHasFloorsMap.get(nextBlock) ?? true)
          : true;

        setFilters((prev) => ({
          ...prev,
          block_public_id: nextBlock,
          floor_public_id: "",
        }));

        if (nextBlock && nextHasFloors) {
          dispatch(fetchCommonFloorsRequest({ block_public_id: nextBlock }));
        } else {
          dispatch(clearCommonFloors());
        }
        return;
      }

      if (field === "department_public_id") {
        const nextDept = sanitizeSingleValue(value as string);
        setFilters((prev) => ({
          ...prev,
          department_public_id: nextDept,
          subdepartment_public_id: "",
        }));
        return;
      }

      if (FREE_TEXT_FILTER_FIELDS.includes(field) && typeof value === "string") {
        const first = value.split(",")[0] ?? "";
        setFilters((prev) => ({
          ...prev,
          [field]: first,
        }));
        return;
      }

      setFilters((prev) => ({
        ...prev,
        [field]:
          typeof value === "string" ? sanitizeSingleValue(value) : value,
      }));
    },
    [blockHasFloorsMap, dispatch]
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      handleFilterChange("search", value);
    },
    [handleFilterChange]
  );

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setItemsPerPage(20);
    setSortField(DEFAULT_SORT_FIELD);
    setSortDirection(DEFAULT_SORT_DIRECTION);
    setCurrentPage(1);
    dispatch(fetchCommonFloorsRequest());
  }, [dispatch]);

  const handleOpenQrModal = useCallback(
    (item: SelectedKeyItem) => {
      dispatch(setSelectedKey(item));
      setQrModalOpen(true);
      if (!item.qr_code) {
        dispatch(fetchKeyQrcodeRequest(item.public_id));
      }
    },
    [dispatch]
  );

  const handleCloseQrModal = useCallback(() => {
    setQrModalOpen(false);
    dispatch(setSelectedKey(null));
  }, [dispatch]);

  const handleOpenCreateModal = useCallback(() => {
    const defaultAvailableStatus =
      statusOptions.find(isAvailableStatusOption)?.value ||
      statusOptions[0]?.value ||
      "";

    const initialBlock = blockOptions[0];
    const initialHasFloors = initialBlock?.value
      ? (blockHasFloorsMap.get(initialBlock.value) ?? true)
      : true;

    const initialFloor = initialHasFloors ? floorOptions[0] : undefined;

    const nextKeyNumber = getNextClavicularioNumber(
      keys,
      initialBlock?.value,
      initialFloor?.value
    );

    const autoCode = generateAutoIdentifierCode(
      initialBlock?.label,
      initialFloor?.label,
      nextKeyNumber,
      initialHasFloors
    );

    wasSubmittingFormRef.current = false;
    syncedDetailIdRef.current = null;
    lastFetchedFormBlockRef.current = null;
    dispatch(clearKeyFeedback());
    dispatch(setSelectedKey(null));
    setEditingKey(null);
    setFormData({
      ...EMPTY_FORM,
      block_id: initialBlock?.value || "",
      floor_id: initialFloor?.value || "",
      key_number: nextKeyNumber,
      identifier_code: autoCode,
      status_id: defaultAvailableStatus,
    });
    setFormErrors({});
    setFormModalOpen(true);
  }, [
    keys,
    statusOptions,
    blockOptions,
    floorOptions,
    blockHasFloorsMap,
    dispatch,
  ]);

  const handleOpenEditModal = useCallback(
    (item: SelectedKeyItem) => {
      const resolvedBlock = resolveOptionValue(
        blockOptions,
        [item.block_public_id, item.block_name],
        item.block_public_id
      );

      const hasFloors = resolvedBlock
        ? (blockHasFloorsMap.get(resolvedBlock) ?? true)
        : true;

      const resolvedFloor = hasFloors
        ? resolveOptionValue(
            floorOptions,
            [item.floor_public_id, item.floor_name],
            item.floor_public_id
          )
        : "";

      const resolvedStatus = resolveOptionValue(
        statusOptions,
        [item.status_public_id, item.status_code, item.status_name],
        item.status_public_id
      );

      wasSubmittingFormRef.current = false;
      syncedDetailIdRef.current = null;
      lastFetchedFormBlockRef.current = null;
      dispatch(clearKeyFeedback());
      dispatch(setSelectedKey(item));
      setEditingKey(item);
      setFormData({
        identifier_code: item.identifier_code || "",
        key_number: item.key_number || "",
        room_name: item.room_name || "",
        has_copy: Boolean(item.has_copy),
        block_id: resolvedBlock,
        floor_id: resolvedFloor,
        department_id: (item.department_public_id || "").trim(),
        subdepartment_id: (item.subdepartment_public_id || "").trim(),
        status_id: resolvedStatus,
        notes: item.notes || "",
      });
      setFormErrors({});
      setFormModalOpen(true);

      dispatch(fetchKeyOnlyRequest(item.public_id));
    },
    [blockOptions, floorOptions, statusOptions, blockHasFloorsMap, dispatch]
  );

  const handleCloseFormModal = useCallback(() => {
    wasSubmittingFormRef.current = false;
    syncedDetailIdRef.current = null;
    lastFetchedFormBlockRef.current = null;
    dispatch(clearKeyFeedback());
    dispatch(setSelectedKey(null));
    setFormModalOpen(false);
    setEditingKey(null);
    setFormErrors({});

    const filterBlock = sanitizeSingleValue(filters.block_public_id);
    if (filterBlock) {
      const filterHasFloors = blockHasFloorsMap.get(filterBlock) ?? true;
      if (filterHasFloors) {
        dispatch(fetchCommonFloorsRequest({ block_public_id: filterBlock }));
      } else {
        dispatch(clearCommonFloors());
      }
    } else {
      dispatch(fetchCommonFloorsRequest());
    }
  }, [dispatch, filters.block_public_id, blockHasFloorsMap]);

  const handleFormFieldChange = useCallback(
    <K extends keyof KeyFormData>(field: K, value: KeyFormData[K]) => {
      if (field === "identifier_code") return;

      setFormErrors((prev) => ({ ...prev, [field]: undefined }));

      setFormData((prev) => {
        const updated: KeyFormData = { ...prev, [field]: value };
        const effectiveHasFloors = updated.block_id
          ? (blockHasFloorsMap.get(updated.block_id) ?? true)
          : true;

        if (field === "block_id") {
          updated.floor_id = "";
        } else if (!effectiveHasFloors) {
          updated.floor_id = "";
        }

        if (field === "department_id") {
          updated.subdepartment_id = "";
        }

        if (!editingKey) {
          if (field === "block_id" || field === "floor_id") {
            const nextKeyNum = getNextClavicularioNumber(
              keys,
              updated.block_id,
              updated.floor_id
            );
            updated.key_number = nextKeyNum;

            const nextBlock =
              blockOptions.find((b) => b.value === updated.block_id)?.label ||
              "";
            const nextFloor = effectiveHasFloors
              ? floorOptions.find((f) => f.value === updated.floor_id)?.label ||
                ""
              : "";

            updated.identifier_code = generateAutoIdentifierCode(
              nextBlock,
              nextFloor,
              nextKeyNum,
              effectiveHasFloors
            );
          } else if (field === "key_number") {
            const nextBlock =
              blockOptions.find((b) => b.value === updated.block_id)?.label ||
              "";
            const nextFloor = effectiveHasFloors
              ? floorOptions.find((f) => f.value === updated.floor_id)?.label ||
                ""
              : "";

            updated.identifier_code = generateAutoIdentifierCode(
              nextBlock,
              nextFloor,
              updated.key_number,
              effectiveHasFloors
            );
          }
        }

        return updated;
      });
    },
    [editingKey, keys, blockOptions, floorOptions, blockHasFloorsMap]
  );

  const validateForm = useCallback((): boolean => {
    const errors: KeyFormErrors = {};
    if (!formData.room_name.trim()) {
      errors.room_name = "Informe o nome da sala ou referência.";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  const handleSubmitForm = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!validateForm()) return;

      dispatch(clearKeyFeedback());
      wasSubmittingFormRef.current = true;

      const resolvedBlockPublicId =
        sanitizeSingleValue(formData.block_id) ||
        sanitizeSingleValue(editingKey?.block_public_id) ||
        null;

      const blockHasFloors = resolvedBlockPublicId
        ? (blockHasFloorsMap.get(resolvedBlockPublicId) ?? true)
        : true;

      const resolvedFloorPublicId = blockHasFloors
        ? sanitizeSingleValue(formData.floor_id) ||
          sanitizeSingleValue(editingKey?.floor_public_id) ||
          null
        : null;

      const resolvedDeptPublicId =
        sanitizeSingleValue(formData.department_id) ||
        sanitizeSingleValue(editingKey?.department_public_id) ||
        null;

      const resolvedSubdeptPublicId =
        sanitizeSingleValue(formData.subdepartment_id) || null;

      const resolvedStatusPublicId =
        sanitizeSingleValue(formData.status_id) ||
        sanitizeSingleValue(editingKey?.status_public_id) ||
        null;

      if (editingKey) {
        const data: UpdateKeyPayload = {
          key_number: formData.key_number.trim() || null,
          room_name: formData.room_name.trim(),
          has_copy: Boolean(formData.has_copy),
          block_public_id: resolvedBlockPublicId,
          floor_public_id: resolvedFloorPublicId,
          department_public_id: resolvedDeptPublicId,
          subdepartment_public_id: resolvedSubdeptPublicId,
          status_public_id: resolvedStatusPublicId,
          notes: formData.notes.trim() || null,
        };

        dispatch(
          updateKeyRequest({
            publicId: editingKey.public_id,
            data,
          })
        );
      } else {
        const payload: CreateKeyPayload = {
          identifier_code: formData.identifier_code.trim().toUpperCase(),
          key_number: formData.key_number.trim() || null,
          room_name: formData.room_name.trim(),
          has_copy: Boolean(formData.has_copy),
          block_public_id: resolvedBlockPublicId,
          floor_public_id: resolvedFloorPublicId,
          department_public_id: resolvedDeptPublicId,
          subdepartment_public_id: resolvedSubdeptPublicId,
          status_public_id: resolvedStatusPublicId,
          notes: formData.notes.trim() || null,
        };

        dispatch(createKeyRequest(payload));
      }
    },
    [validateForm, dispatch, formData, editingKey, blockHasFloorsMap]
  );

  const handleDeleteKey = useCallback(
    (publicId: string) => {
      if (!publicId) return;
      dispatch(deleteKeyRequest(publicId));
    },
    [dispatch]
  );

  return {
    keys,
    selectedKey,
    batchQrCodeItems,
    page,
    pageSize,
    totalItems,
    totalPages,
    loading,
    loadingDetail,
    loadingQrCode,
    loadingBatchQrCode,
    loadingStats,
    submitting,
    error: error || commonError,
    successMessage,
    stats,

    blocks,
    floors,
    statuses,
    blockOptions,
    floorOptions,
    statusOptions,
    blockFilterOptions,
    statusFilterOptions,
    loadingLookups,
    currentBlockHasFloors,
    filterBlockHasFloors,

    currentPage,
    setCurrentPage,
    itemsPerPage,
    handleItemsPerPageChange,
    handleFetchAllKeys,

    sortField,
    sortDirection,
    sortRules,
    handleSort,
    handleRemoveSortRule,

    filters,
    hasActiveFilters,
    handleFilterChange,
    handleSearchChange,
    handleResetFilters,

    selectedPublicIds,
    handleSelectAll,
    handleSelectOne,
    handleClearSelection,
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
  };
}