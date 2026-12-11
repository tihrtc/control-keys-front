// Generic UI Components (Arquitetura Padronizada)
export { Button } from "@/components/ui/Button";
export { CustomCheckbox } from "@/components/ui/CustomCheckbox";
export { CustomDatePicker } from "@/components/ui/CustomDatePicker";
export { CustomDateRangePicker } from "@/components/ui/CustomDateRangePicker";
export { CustomListSelect } from "@/components/ui/CustomListSelect";
export { CustomMultiSelect } from "@/components/ui/CustomMultiSelect";
export { CustomSelect } from "@/components/ui/CustomSelect";

export {
  DataTable,
  StatusBadge,
  formatStatusOptions,
  isRecordDeleted,
  isRecordActive,
} from "@/components/ui/DataTable";

export type {
  DataTableColumn,
  DataTableProps,
  SortClickOptions,
  TableSortRule,
} from "@/components/ui/DataTable";

export { DialogModal } from "@/components/ui/DialogModal";
export type {
  DialogModalProps,
  DialogMode,
  DialogVariant,
} from "@/components/ui/DialogModal";

export { FilterBar } from "@/components/ui/FilterBar";
export { Input } from "@/components/ui/Input";
export { InputErrorTooltip } from "@/components/ui/InputErrorTooltip";
export { PageHeader } from "@/components/ui/PageHeader";
export { Pagination, ALL_ITEMS_PER_PAGE_VALUE } from "@/components/ui/Pagination";
export type { PaginationProps } from "@/components/ui/Pagination";
export { Tooltip } from "@/components/ui/Tooltip";
export { TransferList } from "@/components/ui/TransferList";
export type { TransferListItem } from "@/components/ui/TransferList";
export { CustomTimePicker } from "@/components/ui/CustomTimePicker";

export { KeysTableSection } from "@/components/keys/KeysTableSection";
export { KeyLabelCard } from "@/components/keys/KeyLabelCard";
export { KeyLabelSingleView } from "@/components/keys/KeyLabelSingleView";
export { PrintableA4Sheets } from "@/components/keys/PrintableA4Sheets";
export { KeysTable } from "@/components/keys/KeysTable";
export type { KeysTableProps } from "@/components/keys/KeysTable";
export { KeyFormModal } from "@/components/keys/KeyFormModal";
export type { KeyFormData, KeyFormErrors } from "@/components/keys/KeyFormModal";

export { AppHeader } from "@/components/AppHeader";

export { CollaboratorsTable } from "@/components/collaborators/CollaboratorsTable";
export { CollaboratorQrModal } from "@/components/collaborators/CollaboratorQrModal";
export { CollaboratorDetailsModal } from "@/components/collaborators/CollaboratorDetailsModal";
export { CollaboratorFormModal } from "@/components/collaborators/CollaboratorFormModal";
export type {
  CollaboratorFormInitialValues,
  EditingCollaboratorTarget,
} from "@/components/collaborators/CollaboratorFormModal";
export { CollaboratorLabelPrintModal } from "@/components/collaborators/CollaboratorLabelPrintModal";
export type {
  LabelSize,
  LabelCollaboratorTarget,
} from "@/components/collaborators/CollaboratorLabelPrintModal";

export { MovementFormCard } from "@/components/movements/KeyMovementCard";
export type { KeyMovementCardProps } from "@/components/movements/KeyMovementCard";

export { KeyBoardCard } from "@/components/movements/KeyBoardCard";
export type { KeyBoardCardProps } from "@/components/movements/KeyBoardCard";

export { MovementHistoryCard } from "@/components/movements/MovementHistoryCard";
export type {
  MovementHistoryCardProps,
  HistoryStatusFilter,
} from "@/components/movements/MovementHistoryCard";
export { NotFoundCollaboratorPrompt } from "@/components/movements/NotFoundCollaboratorPrompt";

export { RoleFormModal } from "@/components/permissions/RoleFormModal";
export type { RoleFormModalProps } from "@/components/permissions/RoleFormModal";

export { UserAccessModal } from "@/components/permissions/UserAccessModal";
export type { UserAccessModalProps } from "@/components/permissions/UserAccessModal";