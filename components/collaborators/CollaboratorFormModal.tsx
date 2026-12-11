"use client";

import React, { useEffect, useMemo, useState } from "react";
import { LuX } from "react-icons/lu";
import { CustomSelect, Input } from "@/components";
import { CollaboratorRowItem } from "@/hooks/useCollaborators";
import {
  CreateRequesterInput,
  UpdateUserInput,
  userService,
} from "@/services/userService";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchCommonJobsRequest } from "@/store/slices/commonSlice";
import { SelectOption } from "@/types/shared";
import { SelectedUserItem, UserItem } from "@/types/user";
import { formatCpf, onlyDigits } from "@/utils/format";

const CREATE_USER_TYPE_OPTIONS: SelectOption[] = [
  { value: "requester", label: "Solicitante (Retirada de Chaves)" },
  { value: "system_user", label: "Usuário do Sistema (Portaria / Admin)" },
];

const SYSTEM_ROLE_OPTIONS: SelectOption[] = [
  { value: "operator", label: "Operador" },
  { value: "admin", label: "Administrador" },
];

export type EditingCollaboratorTarget =
  | CollaboratorRowItem
  | SelectedUserItem
  | null;

export interface CollaboratorFormInitialValues {
  registration_number?: string;
  name?: string;
  user_type?: "requester" | "system_user";
  department_public_id?: string;
  job_public_id?: string;
  document_number?: string;
  phone?: string;
  email?: string;
  role?: "operator" | "admin";
}

interface CollaboratorFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingCollaborator?: EditingCollaboratorTarget;
  initialValues?: CollaboratorFormInitialValues;
  submitLabel?: string;
  zIndexClass?: string;
  onSuccess?: (user: UserItem, isEdit: boolean) => void | Promise<void>;
  onCreateSubmit?: (input: CreateRequesterInput) => Promise<UserItem>;
  onUpdateSubmit?: (
    userPublicId: string,
    input: UpdateUserInput
  ) => Promise<UserItem>;
  onLookupSso?: (registrationNumber: string) => Promise<UserItem | null>;
}

function isCollaboratorRowItem(
  target: NonNullable<EditingCollaboratorTarget>
): target is CollaboratorRowItem {
  return "registrationNumber" in target;
}

function resolveCollaboratorFields(
  target: NonNullable<EditingCollaboratorTarget>
) {
  if (isCollaboratorRowItem(target)) {
    const userType: "requester" | "system_user" =
      target.userType === "system_user" ? "system_user" : "requester";
    const role: "operator" | "admin" =
      target.role === "admin" ? "admin" : "operator";

    return {
      publicId: String(target.publicId ?? "").trim(),
      registrationNumber: String(target.registrationNumber ?? "").trim(),
      name: String(target.name ?? "").trim(),
      userType,
      departmentPublicId: String(target.departmentPublicId ?? "").trim(),
      jobPublicId: String(target.jobPublicId ?? "").trim(),
      documentNumber: String(target.documentNumber ?? "").trim(),
      phone: String(target.phone ?? "").trim(),
      email: String(target.email ?? "").trim(),
      role,
    };
  }

  const userType: "requester" | "system_user" =
    target.user_type === "system_user" ? "system_user" : "requester";
  const role: "operator" | "admin" =
    target.role === "admin" ? "admin" : "operator";

  return {
    publicId: String(target.public_id ?? "").trim(),
    registrationNumber: String(target.registration_number ?? "").trim(),
    name: String(target.name ?? "").trim(),
    userType,
    departmentPublicId: String(target.department_public_id ?? "").trim(),
    jobPublicId: String(target.job_public_id ?? "").trim(),
    documentNumber: String(target.document_number ?? "").trim(),
    phone: String(target.phone ?? "").trim(),
    email: String(target.email ?? "").trim(),
    role,
  };
}

export function CollaboratorFormModal({
  isOpen,
  onClose,
  editingCollaborator = null,
  initialValues,
  submitLabel,
  zIndexClass = "z-50",
  onSuccess,
  onCreateSubmit,
  onUpdateSubmit,
  onLookupSso,
}: CollaboratorFormModalProps) {
  const dispatch = useAppDispatch();
  const { jobs, loadingJobs } = useAppSelector((state) => state.common);

  const [lookingUpSso, setLookingUpSso] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateRequesterInput>({
    registration_number: "",
    name: "",
    user_type: "requester",
    department_public_id: "",
    job_public_id: "",
    document_number: "",
    phone: "",
    email: "",
    role: "operator",
  });

  useEffect(() => {
    if (isOpen && (!jobs || jobs.length === 0)) {
      dispatch(fetchCommonJobsRequest());
    }
  }, [isOpen, jobs, dispatch]);

  useEffect(() => {
    if (!isOpen) {
      setFormError(null);
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting && !lookingUpSso) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose, submitting, lookingUpSso]);

  useEffect(() => {
    if (!isOpen) return;

    setFormError(null);

    if (editingCollaborator) {
      const fields = resolveCollaboratorFields(editingCollaborator);
      setFormData({
        registration_number:
          fields.registrationNumber === "—" ? "" : fields.registrationNumber,
        name: fields.name,
        user_type: fields.userType,
        department_public_id: fields.departmentPublicId,
        job_public_id: fields.jobPublicId,
        document_number: formatCpf(fields.documentNumber),
        phone: fields.phone,
        email: fields.email,
        role: fields.role,
      });
    } else {
      setFormData({
        registration_number: initialValues?.registration_number ?? "",
        name: initialValues?.name ?? "",
        user_type: initialValues?.user_type ?? "requester",
        department_public_id: initialValues?.department_public_id ?? "",
        job_public_id: initialValues?.job_public_id ?? "",
        document_number: initialValues?.document_number
          ? formatCpf(initialValues.document_number)
          : "",
        phone: initialValues?.phone ?? "",
        email: initialValues?.email ?? "",
        role: initialValues?.role ?? "operator",
      });
    }
  }, [isOpen, editingCollaborator, initialValues]);

  const jobSelectOptions = useMemo<SelectOption[]>(() => {
    const items = Array.isArray(jobs) ? jobs : [];
    const mapped = items.map((j) => ({
      value: j.public_id,
      label: j.name,
    }));
    return [{ value: "", label: "Selecione o cargo..." }, ...mapped];
  }, [jobs]);

  if (!isOpen) return null;

  const editingFields = editingCollaborator
    ? resolveCollaboratorFields(editingCollaborator)
    : null;

  const handleSsoLookup = async () => {
    const reg = (formData.registration_number ?? "").trim();
    if (!reg) {
      setFormError("Informe a matrícula antes de consultar no SSO.");
      return;
    }

    setLookingUpSso(true);
    setFormError(null);
    try {
      const found = onLookupSso
        ? await onLookupSso(reg)
        : await userService.lookupByRegistration(reg);

      if (!found) {
        setFormError(
          "Matrícula não encontrada no SSO. Preencha os dados manualmente."
        );
        return;
      }

      dispatch(fetchCommonJobsRequest());

      setFormData((prev) => ({
        ...prev,
        registration_number:
          found.registration_number || prev.registration_number,
        name: found.name || prev.name,
        user_type:
          found.user_type === "system_user" ? "system_user" : "requester",
        department_public_id:
          found.department_public_id ||
          found.requester?.department_public_id ||
          prev.department_public_id,
        job_public_id:
          found.job_public_id ||
          found.requester?.job_public_id ||
          prev.job_public_id,
        document_number: formatCpf(
          found.document_number ?? found.requester?.document_number
        ),
        phone: found.phone || found.requester?.phone || prev.phone,
        email: found.email || found.system_user?.email || prev.email,
        role:
          (found.role ?? found.system_user?.role) === "admin"
            ? "admin"
            : "operator",
      }));
    } catch {
      setFormError(
        "Não foi possível consultar a matrícula no SSO. Preencha manualmente."
      );
    } finally {
      setLookingUpSso(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const registrationNumber = (formData.registration_number ?? "").trim();
    const fullName = (formData.name ?? "").trim();
    const emailAddress = (formData.email ?? "").trim();

    if (!fullName) {
      setFormError("O nome completo é obrigatório.");
      return;
    }
    if (formData.user_type === "system_user" && !emailAddress) {
      setFormError(
        "O e-mail institucional é obrigatório para usuários do sistema."
      );
      return;
    }

    const cpfDigits = onlyDigits(formData.document_number);
    if (cpfDigits && cpfDigits.length !== 11) {
      setFormError("Informe um CPF válido com 11 dígitos.");
      return;
    }

    setSubmitting(true);
    try {
      const targetPublicId = editingFields?.publicId;

      if (targetPublicId) {
        const updatePayload: UpdateUserInput = {
          registration_number: registrationNumber || null,
          name: fullName,
          department_public_id: formData.department_public_id || null,
          job_public_id: formData.job_public_id || null,
          document_number: cpfDigits || null,
          phone: (formData.phone ?? "").trim() || null,
          email: emailAddress || undefined,
          role:
            formData.user_type === "system_user"
              ? formData.role || "operator"
              : undefined,
        };

        const updated = onUpdateSubmit
          ? await onUpdateSubmit(targetPublicId, updatePayload)
          : await userService.update(targetPublicId, updatePayload);

        await onSuccess?.(updated, true);
      } else {
        const createPayload: CreateRequesterInput = {
          registration_number: registrationNumber || null,
          name: fullName,
          user_type: formData.user_type,
          department_public_id: formData.department_public_id || null,
          job_public_id: formData.job_public_id || null,
          document_number: cpfDigits || null,
          phone: (formData.phone ?? "").trim() || null,
          email: emailAddress || undefined,
          role:
            formData.user_type === "system_user"
              ? formData.role || "operator"
              : "operator",
        };

        const created = onCreateSubmit
          ? await onCreateSubmit(createPayload)
          : await userService.create(createPayload);

        await onSuccess?.(created, false);
      }

      onClose();
    } catch {
      setFormError(
        "Não foi possível salvar o colaborador. Verifique se a matrícula ou CPF já está cadastrado."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resolvedSubmitLabel =
    submitLabel ??
    (editingCollaborator ? "Salvar Alterações" : "Cadastrar");

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center bg-black/60 backdrop-blur-xs p-4`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface border border-borderSubtle rounded-2xl shadow-xl overflow-hidden text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-borderSubtle flex items-center justify-between">
          <h3 className="text-sm font-bold text-primary">
            {editingFields
              ? `Editar Colaborador${
                  editingFields.registrationNumber &&
                  editingFields.registrationNumber !== "—"
                    ? ` (${editingFields.registrationNumber})`
                    : ""
                }`
              : "Novo Colaborador"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle cursor-pointer"
          >
            <LuX className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmitForm} className="p-5 space-y-4 text-xs">
          {formError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                Matrícula{" "}
                <span className="text-[10px] font-normal normal-case">
                  (opcional)
                </span>
              </label>
              <Input
                type="text"
                value={formData.registration_number ?? ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    registration_number: e.target.value,
                  }))
                }
                placeholder="Opcional (usa CPF/QR Code se vazio)"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                disabled={
                  lookingUpSso ||
                  !(formData.registration_number ?? "").trim()
                }
                onClick={handleSsoLookup}
                className="w-full h-9 px-3 rounded-xl font-semibold bg-badge-bg text-badge-text border border-brand/30 hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {lookingUpSso ? "Buscando..." : "Buscar SSO"}
              </button>
            </div>
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
              Nome Completo *
            </label>
            <Input
              type="text"
              value={formData.name ?? ""}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Nome completo do colaborador"
              autoFocus={!editingCollaborator}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                CPF
              </label>
              <Input
                type="text"
                value={formData.document_number ?? ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    document_number: formatCpf(e.target.value),
                  }))
                }
                placeholder="000.000.000-00"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                Telefone / Ramal
              </label>
              <Input
                type="text"
                value={formData.phone ?? ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    phone: e.target.value,
                  }))
                }
                placeholder="(16) 99999-9999"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                Cargo / Função
              </label>
              <CustomSelect
                searchable
                options={jobSelectOptions}
                value={formData.job_public_id || ""}
                disabled={loadingJobs}
                onChange={(val) =>
                  setFormData((prev) => ({
                    ...prev,
                    job_public_id: val || "",
                  }))
                }
                placeholder={
                  loadingJobs ? "Carregando cargos..." : "Selecione o cargo..."
                }
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                Perfil de Acesso
              </label>
              <CustomSelect
                options={CREATE_USER_TYPE_OPTIONS}
                value={formData.user_type || "requester"}
                disabled={Boolean(editingCollaborator)}
                onChange={(val) =>
                  setFormData((prev) => ({
                    ...prev,
                    user_type: val as "requester" | "system_user",
                  }))
                }
              />
            </div>
          </div>

          {formData.user_type === "system_user" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                  E-mail Institucional *
                </label>
                <Input
                  type="email"
                  value={formData.email ?? ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      email: e.target.value,
                    }))
                  }
                  placeholder="usuario@hef.faepa.br"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                  Nível no Sistema
                </label>
                <CustomSelect
                  options={SYSTEM_ROLE_OPTIONS}
                  value={formData.role || "operator"}
                  onChange={(val) =>
                    setFormData((prev) => ({
                      ...prev,
                      role: val as "operator" | "admin",
                    }))
                  }
                />
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-borderSubtle flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-semibold bg-subtle text-secondary hover:text-primary border border-borderSubtle cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl font-bold bg-hef-gradient text-white shadow-xs hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Salvando..." : resolvedSubmitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}