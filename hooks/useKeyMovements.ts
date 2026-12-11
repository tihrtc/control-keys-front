"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  checkinKeyRequest,
  checkoutKeyRequest,
  clearKeyMovementFeedback,
  fetchKeyBoardRequest,
  fetchKeyMovementsRequest,
} from "@/store/slices/keyMovementSlice";
import {
  clearUserFeedback,
  lookupUserByRegistrationRequest,
} from "@/store/slices/userSlice";
import { fetchCommonUsersRequest } from "@/store/slices/commonSlice";

import { KeyItem } from "@/types/key";
import {
  BoardKeyItem,
  KeyCheckinFormData,
  KeyCheckoutFormData,
  KeyMovementFormErrors,
  KeyMovementItem,
} from "@/types/keyMovement";
import { UserItem } from "@/types/user";
import { SelectOption } from "@/types/shared";
import { CommonKeyOption } from "@/types/common";
import { commonService } from "@/services/commonService";
import { onlyDigits } from "@/utils/format";

export type OperationMode = "CHECKOUT" | "CHECKIN";
export type KeyStatusFilter = "ALL" | "available" | "checked_out";

const INITIAL_MOVEMENTS_LIMIT = 50;

function normalizeKeyCode(value: string): string {
  return value.trim().toLowerCase();
}

function isRealUserPublicId(publicId?: string | null): boolean {
  const clean = (publicId || "").trim();
  return Boolean(clean) && !clean.toLowerCase().startsWith("sso:");
}

export function isAnyKeyCheckedOut(item: BoardKeyItem | KeyItem): boolean {
  if ("is_currently_picked" in item && item.is_currently_picked) {
    return true;
  }
  if ("active_movement" in item && item.active_movement) {
    return true;
  }
  const statusNorm = String(item.status_name ?? "")
    .trim()
    .toLowerCase();
  const statusCodeNorm = String(
    (item as { status_code?: string | null }).status_code ?? ""
  )
    .trim()
    .toUpperCase();

  return (
    statusCodeNorm === "IN_USE" ||
    statusCodeNorm === "CHECKED_OUT" ||
    statusCodeNorm === "OVERDUE" ||
    statusNorm === "checked_out" ||
    statusNorm === "overdue" ||
    statusNorm === "em_uso" ||
    statusNorm === "em uso" ||
    statusNorm === "emprestada"
  );
}

export function useKeyMovements() {
  const dispatch = useAppDispatch();

  const movementsState = useAppSelector((state) => state.keyMovements);
  const authState = useAppSelector((state) => state.auth);
  const usersState = useAppSelector((state) => state.users);
  const commonState = useAppSelector((state) => state.common);

  const movements = useMemo<KeyMovementItem[]>(
    () =>
      Array.isArray(movementsState?.movements) ? movementsState.movements : [],
    [movementsState?.movements]
  );

  const boardKeys = useMemo<BoardKeyItem[]>(
    () =>
      Array.isArray(movementsState?.boardKeys) ? movementsState.boardKeys : [],
    [movementsState?.boardKeys]
  );

  const currentlyPickedKeys = useMemo<BoardKeyItem[]>(
    () =>
      Array.isArray(movementsState?.currentlyPickedKeys)
        ? movementsState.currentlyPickedKeys
        : [],
    [movementsState?.currentlyPickedKeys]
  );

  const mostPickedKeys = useMemo<BoardKeyItem[]>(
    () =>
      Array.isArray(movementsState?.mostPickedKeys)
        ? movementsState.mostPickedKeys
        : [],
    [movementsState?.mostPickedKeys]
  );

  const [commonKeys, setCommonKeys] = useState<CommonKeyOption[]>([]);
  const [loadingCommonKeys, setLoadingCommonKeys] = useState<boolean>(false);

  const loadCommonKeys = useCallback(async () => {
    setLoadingCommonKeys(true);
    try {
      const list = await commonService.getKeys();
      setCommonKeys(Array.isArray(list) ? list : []);
    } catch {
      setCommonKeys([]);
    } finally {
      setLoadingCommonKeys(false);
    }
  }, []);

  const currentOperator = useMemo<UserItem | null>(() => {
    const sessionUser = authState?.user;
    if (!sessionUser) return null;

    const rawUser = sessionUser as unknown as Record<string, unknown>;
    const displayName =
      String(
        rawUser.name ||
          rawUser.display_name ||
          rawUser.sam_account_name ||
          "Operador"
      ).trim() || "Operador";

    const registrationNumber = String(
      rawUser.registration_number ||
        rawUser.numcad ||
        rawUser.sam_account_name ||
        ""
    ).trim();

    const publicId = String(
      rawUser.public_id || rawUser.sam_account_name || "sso-operator"
    ).trim();

    return {
      public_id: publicId,
      registration_number: registrationNumber || null,
      name: displayName,
      user_type: "system_user",
      status_name: "active",
      system_user: {
        email: String(rawUser.mail || rawUser.email || ""),
        role: "operator",
      },
    };
  }, [authState?.user]);

  const users = useMemo<UserItem[]>(() => {
    const map = new Map<string, UserItem>();

    if (Array.isArray(commonState?.users)) {
      for (const item of commonState.users) {
        if (isRealUserPublicId(item?.public_id)) {
          map.set(item.public_id, {
            public_id: item.public_id,
            registration_number: item.registration_number ?? null,
            name: item.nome,
            user_type:
              item.user_type === "system_user" ? "system_user" : "requester",
            requester: {
              document_number: item.document_number ?? null,
              department_name: item.department_name ?? null,
              phone: null,
            },
          });
        }
      }
    }

    if (
      isRealUserPublicId(usersState?.lookedUpUser?.public_id) &&
      usersState?.lookedUpUser &&
      !map.has(usersState.lookedUpUser.public_id)
    ) {
      map.set(usersState.lookedUpUser.public_id, usersState.lookedUpUser);
    }

    return Array.from(map.values());
  }, [commonState?.users, usersState?.lookedUpUser]);

  const userSelectOptions = useMemo<SelectOption[]>(() => {
    return users.map((u) => {
      const reg = (u.registration_number ?? "").trim();
      const doc = (
        u.document_number ??
        u.requester?.document_number ??
        ""
      ).trim();
      const dept = (
        u.department_name ??
        u.requester?.department_name ??
        ""
      ).trim();

      const extras = [doc ? `CPF: ${doc}` : null, dept || null].filter(Boolean);

      const suffix = extras.length > 0 ? ` (${extras.join(" · ")})` : "";
      const prefix = reg ? `${reg} — ` : "";

      return {
        value: u.public_id,
        label: `${prefix}${u.name}${suffix}`,
      };
    });
  }, [users]);

  const [operationMode, setOperationMode] = useState<OperationMode>("CHECKOUT");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<KeyStatusFilter>("ALL");
  const [selectedKeyCodes, setSelectedKeyCodes] = useState<string[]>([]);

  const [checkoutForm, setCheckoutForm] = useState<KeyCheckoutFormData>({
    key_public_id: "",
    requester_user_public_id: "",
    notes: "",
  });

  const [checkinForm, setCheckinForm] = useState<KeyCheckinFormData>({
    key_public_id: "",
    return_user_public_id: "",
    notes: "",
  });

  const [formErrors, setFormErrors] = useState<KeyMovementFormErrors>({});
  const [localFeedback, setLocalFeedback] = useState<string | null>(null);
  const [userSearchTerm, setUserSearchTerm] = useState<string>("");
  const [notFoundLookupTerm, setNotFoundLookupTerm] = useState<string | null>(
    null
  );

  const pendingLookupRegRef = useRef<string | null>(null);
  const lastDispatchedLookupRef = useRef<string>("");
  const lookupDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshData = useCallback(() => {
    dispatch(
      fetchKeyMovementsRequest({ page: 1, page_size: INITIAL_MOVEMENTS_LIMIT })
    );
    dispatch(
      fetchKeyBoardRequest({
        status_filter: statusFilter,
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
      })
    );
    dispatch(fetchCommonUsersRequest());
    loadCommonKeys();
  }, [dispatch, loadCommonKeys, searchQuery, statusFilter]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    return () => {
      if (lookupDebounceRef.current) {
        clearTimeout(lookupDebounceRef.current);
      }
    };
  }, []);

  // Quando o lookup encontra o colaborador
  useEffect(() => {
    const lookedUp = usersState?.lookedUpUser;
    if (!isRealUserPublicId(lookedUp?.public_id) || !lookedUp) return;

    const lookedUpReg = (lookedUp.registration_number ?? "").trim();
    const lookedUpDigits = onlyDigits(
      lookedUp.document_number ?? lookedUp.requester?.document_number ?? ""
    );
    const pendingRaw = pendingLookupRegRef.current;
    const pendingDigits = onlyDigits(pendingRaw || "");

    if (
      pendingRaw &&
      ((lookedUpReg && lookedUpReg === pendingRaw) ||
        (pendingDigits.length === 11 && lookedUpDigits === pendingDigits))
    ) {
      pendingLookupRegRef.current = null;
      lastDispatchedLookupRef.current = "";
      setNotFoundLookupTerm(null);
      setLocalFeedback(null);
      setFormErrors({});

      if (operationMode === "CHECKOUT") {
        setCheckoutForm((prev) => ({
          ...prev,
          requester_user_public_id: lookedUp.public_id,
        }));
      } else {
        setCheckinForm((prev) => ({
          ...prev,
          return_user_public_id: lookedUp.public_id,
        }));
      }
      dispatch(fetchCommonUsersRequest());
    }
  }, [dispatch, usersState?.lookedUpUser, operationMode]);

  // Quando o lookup termina com erro -> abre o alerta/modal de colaborador não encontrado
  useEffect(() => {
    if (
      !usersState?.lookupLoading &&
      usersState?.lookupError &&
      pendingLookupRegRef.current
    ) {
      const searchedTerm = pendingLookupRegRef.current;
      pendingLookupRegRef.current = null;
      lastDispatchedLookupRef.current = "";
      setLocalFeedback(usersState.lookupError);
      setNotFoundLookupTerm(searchedTerm);
    }
  }, [usersState?.lookupLoading, usersState?.lookupError]);

  const dismissNotFoundAlert = useCallback(() => {
    setNotFoundLookupTerm(null);
    lastDispatchedLookupRef.current = "";
  }, []);

  const handleSelectCreatedCollaborator = useCallback(
    (createdUser: UserItem) => {
      setNotFoundLookupTerm(null);
      setLocalFeedback(null);
      setFormErrors({});
      lastDispatchedLookupRef.current = "";
      dispatch(clearUserFeedback());
      dispatch(fetchCommonUsersRequest());

      if (operationMode === "CHECKOUT") {
        setCheckoutForm((prev) => ({
          ...prev,
          requester_user_public_id: createdUser.public_id,
        }));
      } else {
        setCheckinForm((prev) => ({
          ...prev,
          return_user_public_id: createdUser.public_id,
        }));
      }
    },
    [dispatch, operationMode]
  );

  const handleLookupRegistration = useCallback(
    (rawRegistration: string) => {
      const reg = rawRegistration.trim();
      const digitsOnly = onlyDigits(reg);

      // Só dispara consulta remota quando tiver exatamente os 11 dígitos do CPF
      if (!reg || digitsOnly.length !== 11) {
        return;
      }

      const searchKey = digitsOnly;

      const existing = users.find((u) => {
        const userReg = (u.registration_number ?? "").trim();
        const userCpfDigits = onlyDigits(
          u.document_number ?? u.requester?.document_number ?? ""
        );
        return userReg === searchKey || userCpfDigits === digitsOnly;
      });

      if (existing) {
        setNotFoundLookupTerm(null);
        setLocalFeedback(null);
        setFormErrors({});
        if (operationMode === "CHECKOUT") {
          setCheckoutForm((prev) => ({
            ...prev,
            requester_user_public_id: existing.public_id,
          }));
        } else {
          setCheckinForm((prev) => ({
            ...prev,
            return_user_public_id: existing.public_id,
          }));
        }
        return;
      }

      if (
        usersState?.lookupLoading &&
        lastDispatchedLookupRef.current === searchKey
      ) {
        return;
      }

      lastDispatchedLookupRef.current = searchKey;
      pendingLookupRegRef.current = searchKey;
      setNotFoundLookupTerm(null);
      setLocalFeedback(null);
      dispatch(clearUserFeedback());
      dispatch(lookupUserByRegistrationRequest(searchKey));
    },
    [dispatch, operationMode, users, usersState?.lookupLoading]
  );

  const handleUserSearchChange = useCallback(
    (value: string) => {
      setUserSearchTerm(value);
      const trimmed = value.trim();

      if (lookupDebounceRef.current) {
        clearTimeout(lookupDebounceRef.current);
      }

      if (!trimmed) {
        return;
      }

      const digitsOnly = onlyDigits(trimmed);
      const isNumericInput = /^[\d.\-]+$/.test(trimmed);

      // Enquanto não tiver 11 dígitos, garante que o alerta/modal não abra
      if (!isNumericInput || digitsOnly.length !== 11) {
        setNotFoundLookupTerm(null);
        return;
      }

      // 11 dígitos completos -> dispara busca uma única vez após 350ms
      lookupDebounceRef.current = setTimeout(() => {
        handleLookupRegistration(digitsOnly);
      }, 350);
    },
    [handleLookupRegistration]
  );

  const openMovementByKeyPublicId = useMemo(() => {
    const map = new Map<string, KeyMovementItem>();
    for (const mov of movements) {
      if (
        !mov.checkin_time &&
        mov.key_public_id &&
        !map.has(mov.key_public_id)
      ) {
        map.set(mov.key_public_id, mov);
      }
    }
    return map;
  }, [movements]);

  const boardSourceKeys = useMemo<BoardKeyItem[]>(() => {
    return boardKeys.map((item) => {
      if (item.active_movement?.requester_name) {
        return item;
      }
      const openMov = openMovementByKeyPublicId.get(item.public_id);
      if (!openMov || !openMov.requester_user) {
        return item;
      }
      return {
        ...item,
        active_movement: {
          public_id: openMov.public_id,
          checkout_time: openMov.checkout_time,
          requester_public_id: openMov.requester_user.public_id,
          requester_name: openMov.requester_user.name,
          requester_registration_number:
            openMov.requester_user.registration_number ?? "",
          requester_phone: openMov.requester_user.phone ?? null,
        },
      };
    });
  }, [boardKeys, openMovementByKeyPublicId]);

  const availableKeys = useMemo(
    () => boardSourceKeys.filter((item) => !isAnyKeyCheckedOut(item)),
    [boardSourceKeys]
  );

  const checkedOutKeys = useMemo(
    () => boardSourceKeys.filter((item) => isAnyKeyCheckedOut(item)),
    [boardSourceKeys]
  );

  const filteredKeys = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return boardSourceKeys.filter((item) => {
      const isOut = isAnyKeyCheckedOut(item);
      const matchesStatus =
        statusFilter === "ALL"
          ? true
          : statusFilter === "available"
          ? !isOut
          : isOut;

      if (!matchesStatus) return false;
      if (!query) return true;

      return (
        item.identifier_code.toLowerCase().includes(query) ||
        item.room_name.toLowerCase().includes(query) ||
        item.department_name?.toLowerCase().includes(query) ||
        item.block_name?.toLowerCase().includes(query) ||
        item.active_movement?.requester_name.toLowerCase().includes(query) ||
        (item.active_movement?.requester_registration_number || "")
          .toLowerCase()
          .includes(query)
      );
    });
  }, [boardSourceKeys, searchQuery, statusFilter]);

  const keySelectOptions = useMemo<SelectOption[]>(() => {
    return commonKeys.map((item) => {
      const locationParts = [item.bloco, item.andar].filter(Boolean);
      const locationSuffix =
        locationParts.length > 0 ? ` (${locationParts.join(" · ")})` : "";
      return {
        value: item.code,
        label: `${item.code} — ${item.nome}${locationSuffix}`,
      };
    });
  }, [commonKeys]);

  const resolvePublicIdByCode = useCallback(
    (code: string): string => {
      const normalized = normalizeKeyCode(code);
      if (!normalized) return "";

      const fromCommon = commonKeys.find(
        (c) => normalizeKeyCode(c.code) === normalized
      );
      if (fromCommon?.public_id) return fromCommon.public_id;

      const fromBoard = boardSourceKeys.find(
        (b) => normalizeKeyCode(b.identifier_code) === normalized
      );
      return fromBoard?.public_id ?? "";
    },
    [boardSourceKeys, commonKeys]
  );

  const activeKeyPublicIds = useMemo(
    () =>
      selectedKeyCodes
        .map((code) => resolvePublicIdByCode(code))
        .filter(Boolean),
    [selectedKeyCodes, resolvePublicIdByCode]
  );

  const activeKeyPublicId = activeKeyPublicIds[0] ?? "";

  const activeUserPublicId =
    operationMode === "CHECKOUT"
      ? checkoutForm.requester_user_public_id
      : checkinForm.return_user_public_id;

  const activeNotes =
    operationMode === "CHECKOUT" ? checkoutForm.notes : checkinForm.notes;

  const handleSwitchMode = useCallback(
    (mode: OperationMode) => {
      setOperationMode(mode);
      setSelectedKeyCodes([]);
      setFormErrors({});
      setLocalFeedback(null);
      setNotFoundLookupTerm(null);
      dispatch(clearKeyMovementFeedback());
      dispatch(clearUserFeedback());
    },
    [dispatch]
  );

  const handleKeySelectChange = useCallback(
    (selectedCodes: string[]) => {
      setSelectedKeyCodes(selectedCodes);
      setFormErrors((prev) => ({ ...prev, key_public_id: undefined }));
      setLocalFeedback(null);

      const firstCode = selectedCodes[0] ?? "";
      const resolvedPublicId = firstCode
        ? resolvePublicIdByCode(firstCode)
        : "";

      if (operationMode === "CHECKOUT") {
        setCheckoutForm((prev) => ({
          ...prev,
          key_public_id: resolvedPublicId,
        }));
      } else {
        const matchedKey = boardSourceKeys.find(
          (k) =>
            k.public_id === resolvedPublicId ||
            normalizeKeyCode(k.identifier_code) === normalizeKeyCode(firstCode)
        );

        const suggestedReturnUser = isRealUserPublicId(
          matchedKey?.active_movement?.requester_public_id
        )
          ? matchedKey!.active_movement!.requester_public_id
          : "";

        setCheckinForm((prev) => ({
          ...prev,
          key_public_id: resolvedPublicId,
          return_user_public_id:
            prev.return_user_public_id || suggestedReturnUser,
        }));
      }
    },
    [boardSourceKeys, operationMode, resolvePublicIdByCode]
  );

  const handleUserSelectChange = useCallback(
    (userPublicId: string) => {
      setLocalFeedback(null);
      setNotFoundLookupTerm(null);
      const validUserId = isRealUserPublicId(userPublicId) ? userPublicId : "";

      if (operationMode === "CHECKOUT") {
        setFormErrors((prev) => ({
          ...prev,
          requester_user_public_id: undefined,
        }));
        setCheckoutForm((prev) => ({
          ...prev,
          requester_user_public_id: validUserId,
        }));
      } else {
        setFormErrors((prev) => ({
          ...prev,
          return_user_public_id: undefined,
        }));
        setCheckinForm((prev) => ({
          ...prev,
          return_user_public_id: validUserId,
        }));
      }
    },
    [operationMode]
  );

  const handleNotesChange = useCallback(
    (notes: string) => {
      if (operationMode === "CHECKOUT") {
        setCheckoutForm((prev) => ({ ...prev, notes }));
      } else {
        setCheckinForm((prev) => ({ ...prev, notes }));
      }
    },
    [operationMode]
  );

  const handleSelectKeyCard = useCallback(
    (keyItem: BoardKeyItem | KeyItem) => {
      const targetMode: OperationMode = isAnyKeyCheckedOut(keyItem)
        ? "CHECKIN"
        : "CHECKOUT";

      setFormErrors({});
      setLocalFeedback(null);
      dispatch(clearKeyMovementFeedback());

      if (operationMode !== targetMode) {
        setOperationMode(targetMode);
        setSelectedKeyCodes([keyItem.identifier_code]);
      } else {
        setSelectedKeyCodes((prev) =>
          prev.some(
            (c) =>
              normalizeKeyCode(c) === normalizeKeyCode(keyItem.identifier_code)
          )
            ? prev.filter(
                (c) =>
                  normalizeKeyCode(c) !==
                  normalizeKeyCode(keyItem.identifier_code)
              )
            : [...prev, keyItem.identifier_code]
        );
      }

      if (targetMode === "CHECKOUT") {
        setCheckoutForm((prev) => ({
          ...prev,
          key_public_id: keyItem.public_id,
        }));
      } else {
        const suggestedReturnUser = isRealUserPublicId(
          keyItem.active_movement?.requester_public_id
        )
          ? keyItem.active_movement!.requester_public_id
          : "";

        setCheckinForm((prev) => ({
          ...prev,
          key_public_id: keyItem.public_id,
          return_user_public_id:
            prev.return_user_public_id || suggestedReturnUser,
        }));
      }
    },
    [dispatch, operationMode]
  );

  const handleBarcodeScan = useCallback(
    (scannedCode: string) => {
      const cleanCode = scannedCode.trim();
      if (!cleanCode) return;

      const digitsOnly = onlyDigits(cleanCode);
      const isCpf =
        digitsOnly.length === 11 && /^[0-9.\-\s]+$/.test(cleanCode);

      if (isCpf) {
        const matchedUser = users.find((u) => {
          const userCpf = onlyDigits(
            u.document_number ?? u.requester?.document_number ?? ""
          );
          const userReg = (u.registration_number ?? "").trim();
          return userCpf === digitsOnly || userReg === digitsOnly;
        });

        if (matchedUser) {
          handleUserSelectChange(matchedUser.public_id);
        } else {
          handleLookupRegistration(digitsOnly);
        }
        return;
      }

      const normalized = normalizeKeyCode(cleanCode);

      const matchedBoardKey = boardSourceKeys.find(
        (item) => normalizeKeyCode(item.identifier_code) === normalized
      );
      if (matchedBoardKey) {
        handleSelectKeyCard(matchedBoardKey);
        return;
      }

      const matchedCommon = commonKeys.find(
        (c) => normalizeKeyCode(c.code) === normalized
      );
      if (matchedCommon) {
        const alreadySelected = selectedKeyCodes.some(
          (c) => normalizeKeyCode(c) === normalized
        );
        handleKeySelectChange(
          alreadySelected
            ? selectedKeyCodes.filter(
                (c) => normalizeKeyCode(c) !== normalized
              )
            : [...selectedKeyCodes, matchedCommon.code]
        );
        return;
      }

      setLocalFeedback(`Chave "${cleanCode}" não encontrada no cadastro.`);
    },
    [
      boardSourceKeys,
      commonKeys,
      handleKeySelectChange,
      handleLookupRegistration,
      handleSelectKeyCard,
      handleUserSelectChange,
      selectedKeyCodes,
      users,
    ]
  );

  const handleSubmit = useCallback(
    (e?: React.FormEvent) => {
      if (e) {
        e.preventDefault();
      }

      setLocalFeedback(null);
      dispatch(clearKeyMovementFeedback());

      const errors: KeyMovementFormErrors = {};

      if (activeKeyPublicIds.length === 0) {
        errors.key_public_id = "Selecione pelo menos uma chave.";
      }

      if (operationMode === "CHECKOUT") {
        if (!isRealUserPublicId(checkoutForm.requester_user_public_id)) {
          errors.requester_user_public_id =
            "Selecione um colaborador cadastrado ou busque pela matrícula/CPF.";
        }
      } else {
        if (!isRealUserPublicId(checkinForm.return_user_public_id)) {
          errors.return_user_public_id =
            "Selecione um colaborador cadastrado ou busque pela matrícula/CPF.";
        }
      }

      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }

      setFormErrors({});

      if (operationMode === "CHECKOUT") {
        dispatch(
          checkoutKeyRequest({
            key_public_id: activeKeyPublicIds[0],
            key_public_ids: activeKeyPublicIds,
            requester_user_public_id: checkoutForm.requester_user_public_id,
            notes: checkoutForm.notes.trim() || null,
          })
        );
      } else {
        dispatch(
          checkinKeyRequest({
            keyPublicId: activeKeyPublicIds[0],
            payload: {
              key_public_id: activeKeyPublicIds[0],
              key_public_ids: activeKeyPublicIds,
              return_user_public_id: checkinForm.return_user_public_id,
              notes: checkinForm.notes.trim() || null,
            },
          })
        );
      }
    },
    [activeKeyPublicIds, checkinForm, checkoutForm, dispatch, operationMode]
  );

  const prevSubmittingRef = useRef<boolean>(false);
  useEffect(() => {
    const isSubmitting = Boolean(movementsState?.submitting);
    if (prevSubmittingRef.current && !isSubmitting && !movementsState?.error) {
      if (operationMode === "CHECKOUT") {
        setCheckoutForm({
          key_public_id: "",
          requester_user_public_id: "",
          notes: "",
        });
      } else {
        setCheckinForm({
          key_public_id: "",
          return_user_public_id: "",
          notes: "",
        });
      }
      setSelectedKeyCodes([]);
      setUserSearchTerm("");
      setNotFoundLookupTerm(null);
      pendingLookupRegRef.current = null;
      lastDispatchedLookupRef.current = "";

      dispatch(
        fetchKeyBoardRequest({
          status_filter: statusFilter,
          ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
        })
      );
      dispatch(
        fetchKeyMovementsRequest({ page: 1, page_size: INITIAL_MOVEMENTS_LIMIT })
      );
      dispatch(fetchCommonUsersRequest());
      loadCommonKeys();
    }
    prevSubmittingRef.current = isSubmitting;
  }, [
    dispatch,
    movementsState?.submitting,
    movementsState?.error,
    operationMode,
    statusFilter,
    searchQuery,
    loadCommonKeys,
  ]);

  const loading =
    Boolean(movementsState?.loading) ||
    Boolean(movementsState?.boardLoading) ||
    Boolean(commonState?.loadingUsers) ||
    loadingCommonKeys;

  const lookupLoading = Boolean(usersState?.lookupLoading);
  const submitting = Boolean(movementsState?.submitting);

  const feedbackMessage =
    localFeedback ||
    movementsState?.error ||
    movementsState?.successMessage ||
    usersState?.error ||
    commonState?.error ||
    null;

  return {
    users,
    userSelectOptions,
    currentOperator,
    movements,
    boardKeys: boardSourceKeys,
    currentlyPickedKeys,
    mostPickedKeys,
    availableKeys,
    checkedOutKeys,
    filteredKeys,
    commonKeys,
    keySelectOptions,
    loading,
    lookupLoading,
    submitting,
    operationMode,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    userSearchTerm,
    feedbackMessage,
    formErrors,
    selectedKeyCodes,
    activeKeyPublicIds,
    activeKeyPublicId,
    activeUserPublicId,
    activeNotes,
    notFoundLookupTerm,
    dismissNotFoundAlert,
    handleSelectCreatedCollaborator,
    handleSwitchMode,
    handleBarcodeScan,
    handleSelectKeyCard,
    handleKeySelectChange,
    handleUserSelectChange,
    handleUserSearchChange,
    handleLookupRegistration,
    handleNotesChange,
    handleSubmit,
    refreshData,
  };
}