"use client";

import React, { useEffect, useMemo, useState } from "react";
import { LuUserPlus, LuTriangleAlert, LuX } from "react-icons/lu";
import { CreateRequesterInput, userService } from "@/services/userService";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchCommonJobsRequest } from "@/store/slices/commonSlice";
import { UserItem } from "@/types/user";
import { SelectOption } from "@/types/shared";
import { formatCpf, onlyDigits } from "@/utils/format";
import { CustomSelect, Input } from "@/components";

const CREATE_USER_TYPE_OPTIONS: SelectOption[] = [
  { value: "requester", label: "Solicitante (Retirada de Chaves)" },
  { value: "system_user", label: "Usuário do Sistema (Portaria / Admin)" },
];

const SYSTEM_ROLE_OPTIONS: SelectOption[] = [
  { value: "operator", label: "Operador" },
  { value: "admin", label: "Administrador" },
];

interface NotFoundCollaboratorPromptProps {
  searchedTerm: string | null;
  onDismiss: () => void;
  onCollaboratorCreated: (user: UserItem) => void;
}

export function NotFoundCollaboratorPrompt({
  searchedTerm,
  onDismiss,
  onCollaboratorCreated,
}: NotFoundCollaboratorPromptProps) {
  const dispatch = useAppDispatch();
  const { jobs, loadingJobs } = useAppSelector((state) => state.common);

  const [showCreateForm, setShowCreateForm] = useState(false);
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
    if (showCreateForm && (!jobs || jobs.length === 0)) {
      dispatch(fetchCommonJobsRequest());
    }
  }, [showCreateForm, jobs, dispatch]);

  const jobSelectOptions = useMemo<SelectOption[]>(() => {
    const items = Array.isArray(jobs) ? jobs : [];
    const mapped = items.map((j) => ({
      value: j.public_id,
      label: j.name,
    }));
    return [{ value: "", label: "Selecione o cargo..." }, ...mapped];
  }, [jobs]);

  useEffect(() => {
    if (searchedTerm && typeof document !== "undefined") {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      document.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    }
  }, [searchedTerm]);

  if (!searchedTerm) return null;

  const handleOpenQuickCreate = () => {
    const digits = onlyDigits(searchedTerm);
    setFormError(null);

    setFormData({
      registration_number: digits.length === 11 ? "" : searchedTerm.trim(),
      name: "",
      user_type: "requester",
      department_public_id: "",
      job_public_id: "",
      document_number: digits.length === 11 ? formatCpf(digits) : "",
      phone: "",
      email: "",
      role: "operator",
    });

    setShowCreateForm(true);
  };

  const handleCloseAll = () => {
    setShowCreateForm(false);
    setFormError(null);
    onDismiss();
  };

  const handleSsoLookup = async () => {
    const reg = (formData.registration_number ?? "").trim();
    if (!reg) {
      setFormError("Informe a matrícula antes de consultar no SSO.");
      return;
    }

    setLookingUpSso(true);
    setFormError(null);
    try {
      const found = await userService.lookupByRegistration(reg);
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
          found.department_public_id ??
          found.requester?.department_public_id ??
          prev.department_public_id,
        job_public_id:
          found.job_public_id ??
          found.requester?.job_public_id ??
          prev.job_public_id,
        document_number: formatCpf(
          found.document_number ?? found.requester?.document_number
        ),
        phone: found.phone ?? found.requester?.phone ?? prev.phone,
        email: found.email ?? found.system_user?.email ?? prev.email,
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
      const created = await userService.create({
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
      });

      setShowCreateForm(false);
      onCollaboratorCreated(created);
    } catch {
      setFormError(
        "Não foi possível salvar o colaborador. Verifique se a matrícula ou CPF já está cadastrado."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={handleCloseAll}
    >
      {!showCreateForm ? (
        <div
          className="w-full max-w-md bg-surface border border-borderSubtle rounded-2xl shadow-2xl overflow-hidden text-primary"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-4 border-b border-borderSubtle flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-500">
              <LuTriangleAlert className="w-4 h-4" />
              <h3 className="text-sm font-bold text-primary">
                Colaborador não encontrado
              </h3>
            </div>
            <button
              type="button"
              onClick={handleCloseAll}
              className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle cursor-pointer"
            >
              <LuX className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-3 text-xs">
            <p className="text-secondary leading-relaxed">
              O identificador{" "}
              <span className="font-mono font-bold text-primary">
                {searchedTerm}
              </span>{" "}
              não foi localizado no banco local nem no gateway SSO.
            </p>
            <p className="text-primary font-medium">
              Deseja cadastrar este colaborador agora para continuar a
              movimentação?
            </p>
          </div>

          <div className="px-5 py-3.5 border-t border-borderSubtle bg-subtle/50 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCloseAll}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface border border-borderSubtle text-secondary hover:text-primary cursor-pointer"
            >
              Não, cancelar
            </button>
            <button
              type="button"
              onClick={handleOpenQuickCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-hef-gradient text-white hover:opacity-95 cursor-pointer"
            >
              <LuUserPlus className="w-3.5 h-3.5" />
              Sim, cadastrar colaborador
            </button>
          </div>
        </div>
      ) : (
        <div
          className="w-full max-w-lg bg-surface border border-borderSubtle rounded-2xl shadow-2xl overflow-hidden text-primary"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-4 border-b border-borderSubtle flex items-center justify-between">
            <h3 className="text-sm font-bold text-primary">Novo Colaborador</h3>
            <button
              type="button"
              onClick={handleCloseAll}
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
                autoFocus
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
                    loadingJobs
                      ? "Carregando cargos..."
                      : "Selecione o cargo..."
                  }
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                  Tipo de Perfil
                </label>
                <CustomSelect
                  options={CREATE_USER_TYPE_OPTIONS}
                  value={formData.user_type || "requester"}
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
                    Nível de Acesso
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
                onClick={handleCloseAll}
                className="px-4 py-2 rounded-xl font-semibold bg-subtle border border-borderSubtle text-secondary hover:text-primary cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl font-bold bg-hef-gradient text-white hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Salvando..." : "Cadastrar Colaborador"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}