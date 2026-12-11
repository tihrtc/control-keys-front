import { SortDirection } from "@/types/shared";

export type LabelSizeType = "50x30" | "60x40" | "80x50";

export type LabelTargetType = "collaborator" | "key";

/** Impressora detectada diretamente no SO / CUPS (GET /printers/system) */
export interface SystemPrinterItem {
  name: string;
  is_default: boolean;
  status?: string | null;
  driver?: string | null;
  uri?: string | null;
  is_online: boolean;
}

/** Item enxuto retornado na listagem paginada da tabela (PrinterTableItemResponse) */
export interface PrinterTableItem {
  public_id: string;
  name: string;
  system_name: string;
  location?: string | null;
  default_label_size: LabelSizeType;
  is_default: boolean;
  is_active: boolean;
}

/** Item completo (GET /printers/{public_id}, POST /printers, PATCH /printers/{public_id}) */
export interface PrinterItem {
  public_id: string;
  name: string;
  system_name: string;
  location?: string | null;
  default_label_size: LabelSizeType;
  dpi: number;
  is_default: boolean;
  is_active: boolean;
  notes?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

/** Tipo unificado para o item selecionado nos modais (tabela + detalhe parcial) */
export type SelectedPrinterItem = PrinterTableItem &
  Partial<Omit<PrinterItem, keyof PrinterTableItem>>;

/** Resultado do envio de impressão RAW (POST /printers/print/*) */
export interface PrintJobResult {
  printed: boolean;
  printer_name: string;
  label_size: LabelSizeType;
  copies: number;
  target_type: LabelTargetType;
  job_id?: string | null;
}

export interface PrinterListParams {
  search?: string;
  system_name?: string;
  is_active?: boolean;
  all?: boolean;
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: SortDirection;
}

export interface PaginatedPrintersData {
  items: PrinterTableItem[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface CreatePrinterPayload {
  name: string;
  system_name: string;
  location?: string | null;
  default_label_size?: LabelSizeType;
  dpi?: number;
  is_default?: boolean;
  is_active?: boolean;
  notes?: string | null;
}

export interface UpdatePrinterPayload {
  name?: string;
  system_name?: string;
  location?: string | null;
  default_label_size?: LabelSizeType;
  dpi?: number;
  is_default?: boolean;
  is_active?: boolean;
  notes?: string | null;
}

/** Payload para impressão de etiqueta de colaborador (POST /printers/print/collaborator) */
export interface PrintCollaboratorLabelPayload {
  printer_name: string;
  label_size: LabelSizeType;
  copies?: number;
  collaborator_public_id?: string | null;
  collaborator_name: string;
  registration_number?: string | null;
  cpf?: string | null;
  department_name?: string | null;
}

/** Item individual de chave para impressão unitária ou em lote */
export interface PrintKeyLabelItem {
  key_public_id?: string | null;
  identifier_code: string;
  key_number?: string | null;
  room_name: string;
  block_name?: string | null;
  floor_name?: string | null;
}

/** Payload para impressão unitária ou em lote de chaves (POST /printers/print/keys) */
export interface PrintKeyLabelsPayload {
  printer_name: string;
  label_size: LabelSizeType;
  copies?: number;
  items: PrintKeyLabelItem[];
}

export interface PrinterFormData {
  name: string;
  system_name: string;
  location: string;
  default_label_size: LabelSizeType;
  dpi: number;
  is_default: boolean;
  is_active: boolean;
  notes: string;
}

export interface PrinterFormErrors {
  name?: string;
  system_name?: string;
}

export interface PrinterState {
  printers: PrinterTableItem[];
  systemPrinters: SystemPrinterItem[];
  selectedPrinter: SelectedPrinterItem | null;
  lastPrintJob: PrintJobResult | null;
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  loading: boolean;
  loadingSystemPrinters: boolean;
  loadingDetail: boolean;
  printing: boolean;
  submitting: boolean;
  error: string | null;
  successMessage: string | null;
}

export type PrinterSearchAllParams = Omit<
  PrinterListParams,
  "page" | "page_size"
> & {
  all?: boolean;
  page?: number;
  page_size?: number;
};

export interface BackendPaginatedPrintersResponse {
  items: PrinterTableItem[];
  pagination?: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
  page?: number;
  page_size?: number;
  total_items?: number;
  total_pages?: number;
}