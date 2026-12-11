"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useKeyMovements } from "@/hooks/useKeyMovements";
import { useBarcodeScanner } from "@/hooks/useBarcodeScanner";
import { useDialogModal } from "@/hooks/useDialogModal";
import { PermissionGate } from "@/components/common/PermissionGate";
import {
  DialogModal,
  MovementFormCard,
  KeyBoardCard,
  MovementHistoryCard,
  NotFoundCollaboratorPrompt,
  CollaboratorLabelPrintModal,
  LabelCollaboratorTarget,
} from "@/components";

export default function HomePage() {
  const {
    users,
    userSelectOptions,
    currentOperator,
    movements,
    boardKeys,
    availableKeys,
    checkedOutKeys,
    keySelectOptions,
    filteredKeys,
    commonKeys,
    loading,
    lookupLoading,
    submitting,
    operationMode,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    feedbackMessage,
    formErrors,
    selectedKeyCodes,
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
    handleNotesChange,
    handleSubmit,
    refreshData,
  } = useKeyMovements();

  const dialog = useDialogModal();

  const [collaboratorToPrint, setCollaboratorToPrint] =
    useState<LabelCollaboratorTarget | null>(null);

  useBarcodeScanner({
    onScan: handleBarcodeScan,
  });

  const selectedCollaborator = useMemo(
    () => users.find((u) => u.public_id === activeUserPublicId) ?? null,
    [users, activeUserPublicId]
  );

  // Vincula o colaborador recém-criado e pergunta se deseja imprimir a etiqueta
  const handleCollaboratorCreatedAndAskPrint = useCallback(
    (
      createdCollaborator: Parameters<typeof handleSelectCreatedCollaborator>[0]
    ) => {
      handleSelectCreatedCollaborator(createdCollaborator);

      const target = createdCollaborator as LabelCollaboratorTarget;
      const collaboratorName = target?.name || "colaborador cadastrado";

      dialog.confirm({
        variant: "confirm",
        title: "Imprimir etiqueta do colaborador?",
        description: (
          <>
            O colaborador{" "}
            <strong className="text-primary font-semibold">
              {collaboratorName}
            </strong>{" "}
            foi cadastrado com sucesso. Deseja imprimir a etiqueta com QR Code
            agora?
          </>
        ),
        confirmLabel: "Sim, imprimir",
        cancelLabel: "Agora não",
        onConfirm: () => {
          setCollaboratorToPrint(target);
        },
      });
    },
    [handleSelectCreatedCollaborator, dialog]
  );

  const handleConfirmMovementSubmit = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();

      if (selectedKeyCodes.length === 0 || !activeUserPublicId) {
        handleSubmit();
        return;
      }

      const isCheckout = operationMode === "CHECKOUT";
      const count = selectedKeyCodes.length;
      const codesLabel = selectedKeyCodes.join(", ");
      const collaboratorName =
        selectedCollaborator?.name || "colaborador selecionado";

      dialog.confirm({
        variant: isCheckout ? "confirm" : "success",
        title: isCheckout ? "Confirmar retirada" : "Confirmar devolução",
        description: (
          <>
            Deseja registrar a{" "}
            <strong className="text-primary font-semibold">
              {isCheckout ? "retirada" : "devolução"}
            </strong>{" "}
            {count === 1 ? "da chave" : "das chaves"}{" "}
            <strong className="text-primary font-semibold">{codesLabel}</strong>{" "}
            {isCheckout ? "para" : "por"}{" "}
            <strong className="text-primary font-semibold">
              {collaboratorName}
            </strong>
            ?
          </>
        ),
        confirmLabel: isCheckout ? "Confirmar retirada" : "Confirmar devolução",
        cancelLabel: "Cancelar",
        onConfirm: () => {
          handleSubmit();
        },
      });
    },
    [
      selectedKeyCodes,
      activeUserPublicId,
      operationMode,
      selectedCollaborator,
      dialog,
      handleSubmit,
    ]
  );

  return (
    <div className="min-h-screen bg-app text-primary transition-colors">
      <main className="max-w-360 mx-auto p-4 lg:p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <MovementFormCard
            operationMode={operationMode}
            loading={loading}
            lookupLoading={lookupLoading}
            submitting={submitting}
            keySelectOptions={keySelectOptions}
            selectedKeyCodes={selectedKeyCodes}
            userSelectOptions={userSelectOptions}
            activeUserPublicId={activeUserPublicId}
            activeNotes={activeNotes}
            formErrors={formErrors}
            feedbackMessage={feedbackMessage}
            boardKeys={boardKeys}
            commonKeys={commonKeys}
            users={users}
            currentOperator={currentOperator}
            onRefresh={refreshData}
            onSwitchMode={handleSwitchMode}
            onKeySelectChange={handleKeySelectChange}
            onUserSelectChange={handleUserSelectChange}
            onUserSearchChange={handleUserSearchChange}
            onNotesChange={handleNotesChange}
            onSubmit={handleConfirmMovementSubmit}
          />

          <KeyBoardCard
            availableCount={availableKeys.length}
            checkedOutCount={checkedOutKeys.length}
            filteredKeys={filteredKeys}
            selectedKeyCodes={selectedKeyCodes}
            searchQuery={searchQuery}
            statusFilter={statusFilter}
            onSearchChange={setSearchQuery}
            onStatusFilterChange={setStatusFilter}
            onSelectKeyCard={handleSelectKeyCard}
          />
        </div>

        <MovementHistoryCard movements={movements} />
      </main>

      <PermissionGate permission="collaborators.create">
        <NotFoundCollaboratorPrompt
          searchedTerm={notFoundLookupTerm}
          onDismiss={dismissNotFoundAlert}
          onCollaboratorCreated={handleCollaboratorCreatedAndAskPrint}
        />
      </PermissionGate>

      <CollaboratorLabelPrintModal
        isOpen={Boolean(collaboratorToPrint)}
        collaborator={collaboratorToPrint}
        onClose={() => setCollaboratorToPrint(null)}
      />

      <DialogModal {...dialog.dialogProps} />
    </div>
  );
}