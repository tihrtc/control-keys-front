import {
    CreatePrinterPayload,
    LabelSizeType,
    PrintJobResult,
    PrintKeyLabelsPayload,
    PrinterItem,
} from "@/types/printer";

export interface SystemPrinter {
    name: string;
    ip?: string;
    isDefault?: boolean;
    status?: string;
    isOnline?: boolean;
}

export interface CachedIpPrinter {
    id: string;
    name: string;
    ip: string;
    isDefault?: boolean;
    defaultLabelSize?: LabelSizeType;
}

const STORAGE_KEY = "control_keys_ip_printers";

const ZPL_PRESETS: Record<
    LabelSizeType,
    {
        pw: number;
        ll: number;
        qrX: number;
        qrY: number;
        mag: number;
        textX: number;
        nameFont: number;
        infoFont: number;
        deptFont: number;
        nameY: number;
        stepY: number;
    }
> = {
    "50x30": {
        pw: 400,
        ll: 240,
        qrX: 16,
        qrY: 20,
        mag: 5,
        textX: 175,
        nameFont: 23,
        infoFont: 19,
        deptFont: 17,
        nameY: 24,
        stepY: 26,
    },
    "60x40": {
        pw: 480,
        ll: 320,
        qrX: 20,
        qrY: 32,
        mag: 6,
        textX: 215,
        nameFont: 27,
        infoFont: 22,
        deptFont: 19,
        nameY: 36,
        stepY: 32,
    },
    "80x50": {
        pw: 640,
        ll: 400,
        qrX: 28,
        qrY: 44,
        mag: 8,
        textX: 280,
        nameFont: 34,
        infoFont: 26,
        deptFont: 22,
        nameY: 48,
        stepY: 40,
    },
};

function sanitizeZplText(value?: string | null): string {
    if (!value) return "";
    return String(value)
        .replace(/[\^~]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

export function buildCollaboratorZpl(payload: {
    labelSize: LabelSizeType;
    copies: number;
    collaboratorName: string;
    registrationNumber?: string | null;
    cpf?: string | null;
    department?: string | null;
}): string {
    const cfg = ZPL_PRESETS[payload.labelSize] ?? ZPL_PRESETS["50x30"];
    const textWidth = Math.max(120, cfg.pw - cfg.textX - 16);

    const cpfDigits = (payload.cpf ?? "").replace(/\D/g, "");
    const qrValue =
        cpfDigits.length === 11
            ? cpfDigits
            : sanitizeZplText(
                payload.registrationNumber || payload.collaboratorName
            );

    const lines: string[] = [
        "^XA",
        "^CI28",
        `^PW${cfg.pw}`,
        `^LL${cfg.ll}`,
        "^LH0,0",
        `^FO${cfg.qrX},${cfg.qrY}^BQN,2,${cfg.mag}^FDMA,${qrValue}^FS`,
        `^FO${cfg.textX},${cfg.nameY}^A0N,${cfg.nameFont},${cfg.nameFont}^FB${textWidth},2,2,L,0^FD${sanitizeZplText(
            payload.collaboratorName
        ).toUpperCase()}^FS`,
    ];

    let y = cfg.nameY + cfg.nameFont * 2 + 12;

    if (payload.registrationNumber) {
        lines.push(
            `^FO${cfg.textX},${y}^A0N,${cfg.infoFont},${cfg.infoFont}^FDMat: ${sanitizeZplText(
                payload.registrationNumber
            )}^FS`
        );
        y += cfg.stepY;
    }

    if (payload.cpf) {
        lines.push(
            `^FO${cfg.textX},${y}^A0N,${cfg.infoFont},${cfg.infoFont}^FDCPF: ${sanitizeZplText(
                payload.cpf
            )}^FS`
        );
        y += cfg.stepY;
    }

    if (payload.department) {
        lines.push(
            `^FO${cfg.textX},${y}^A0N,${cfg.deptFont},${cfg.deptFont}^FB${textWidth},1,0,L,0^FD${sanitizeZplText(
                payload.department
            ).toUpperCase()}^FS`
        );
    }

    lines.push(`^PQ${Math.max(1, payload.copies)},0,1,Y`, "^XZ");
    return `${lines.join("\r\n")}\r\n`;
}

export function buildKeyLabelsZpl(payload: PrintKeyLabelsPayload): string {
    const cfg = ZPL_PRESETS[payload.label_size] ?? ZPL_PRESETS["50x30"];
    const textWidth = Math.max(120, cfg.pw - cfg.textX - 16);
    const copies = Math.max(1, payload.copies ?? 1);

    return payload.items
        .map((item) => {
            const code = sanitizeZplText(item.identifier_code).toUpperCase();
            const room = sanitizeZplText(item.room_name).toUpperCase();
            const keyNum = sanitizeZplText(item.key_number);
            const location = [
                sanitizeZplText(item.block_name),
                sanitizeZplText(item.floor_name),
            ]
                .filter(Boolean)
                .join(" - ")
                .toUpperCase();

            const lines: string[] = [
                "^XA",
                "^CI28",
                `^PW${cfg.pw}`,
                `^LL${cfg.ll}`,
                "^LH0,0",
                `^FO${cfg.qrX},${cfg.qrY}^BQN,2,${cfg.mag}^FDMA,${code}^FS`,
                `^FO${cfg.textX},${cfg.nameY}^A0N,${cfg.nameFont + 2},${cfg.nameFont + 2
                }^FD${code}^FS`,
            ];

            let y = cfg.nameY + cfg.nameFont + 12;

            if (keyNum) {
                lines.push(
                    `^FO${cfg.textX},${y}^A0N,${cfg.infoFont},${cfg.infoFont}^FDChave N: ${keyNum}^FS`
                );
                y += cfg.stepY;
            }

            if (room) {
                lines.push(
                    `^FO${cfg.textX},${y}^A0N,${cfg.infoFont},${cfg.infoFont}^FB${textWidth},2,2,L,0^FD${room}^FS`
                );
                y += cfg.stepY * 2;
            }

            if (location) {
                lines.push(
                    `^FO${cfg.textX},${y}^A0N,${cfg.deptFont},${cfg.deptFont}^FB${textWidth},1,0,L,0^FD${location}^FS`
                );
            }

            lines.push(`^PQ${copies},0,1,Y`, "^XZ");
            return `${lines.join("\r\n")}\r\n`;
        })
        .join("");
}

function readStorage(): CachedIpPrinter[] {
    if (typeof window === "undefined") return [];
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeStorage(list: CachedIpPrinter[]): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function resolveIpFromPrinterName(printerName: string): string {
    const cached = readStorage();
    const found = cached.find(
        (p) =>
            p.name === printerName ||
            p.ip === printerName ||
            `${p.name} (${p.ip})` === printerName
    );
    if (found?.ip) return found.ip.trim();

    // Caso o valor selecionado já seja um IP direto (ex.: "192.168.3.50")
    const ipMatch = printerName.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
    if (ipMatch) return ipMatch[0];

    throw new Error(
        `Impressora "${printerName}" não possui um endereço IP cadastrado no cache.`
    );
}

async function postZplToZebraHttp(ip: string, zpl: string): Promise<void> {
    const cleanIp = ip.replace(/^https?:\/\//i, "").split("/")[0].trim();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
        await fetch(`http://${cleanIp}/pstprnt`, {
            method: "POST",
            mode: "no-cors",
            headers: {
                "Content-Type": "text/plain;charset=UTF-8",
            },
            body: zpl,
            signal: controller.signal,
        });
    } catch {
        throw new Error(
            `Não foi possível enviar para a Zebra (${cleanIp}). Verifique se a impressora está ligada na rede e se o navegador permite conteúdo HTTP local.`
        );
    } finally {
        clearTimeout(timeout);
    }
}

export const printerService = {
    /**
     * Usado pelo printerSaga (handleFetchSystemPrinters e fallback de handleFetchPrinters)
     */
    async listSystemPrinters(): Promise<SystemPrinter[]> {
        return readStorage().map((item) => ({
            name: `${item.name} (${item.ip})`,
            ip: item.ip,
            isDefault: Boolean(item.isDefault),
            status: "Ready",
            isOnline: true,
        }));
    },

    /**
     * Usado pelo printerSaga (handleCreatePrinter) para salvar IP no cache do navegador
     */
    async create(payload: CreatePrinterPayload): Promise<PrinterItem> {
        const current = readStorage();
        const ip = (payload.system_name || "").trim();
        const name = (payload.name || `Zebra ${ip}`).trim();
        const isDefault = Boolean(payload.is_default ?? current.length === 0);

        const newItem: CachedIpPrinter = {
            id: `${Date.now()}`,
            name,
            ip,
            isDefault,
            defaultLabelSize: payload.default_label_size ?? "50x30",
        };

        const updated = current
            .map((item) => (isDefault ? { ...item, isDefault: false } : item))
            .concat(newItem);

        writeStorage(updated);

        return {
            public_id: newItem.id,
            name: newItem.name,
            system_name: newItem.ip,
            default_label_size: newItem.defaultLabelSize ?? "50x30",
            dpi: payload.dpi ?? 203,
            is_default: Boolean(newItem.isDefault),
            is_active: true,
        };
    },

    /**
     * Usado pelo printerSaga (handleDeletePrinter) para remover IP do cache
     */
    async remove(idOrName: string): Promise<void> {
        const updated = readStorage().filter(
            (item) =>
                item.id !== idOrName &&
                item.ip !== idOrName &&
                `${item.name} (${item.ip})` !== idOrName
        );
        if (updated.length > 0 && !updated.some((p) => p.isDefault)) {
            updated[0].isDefault = true;
        }
        writeStorage(updated);
    },

    /**
     * Usado pelo printerSaga (handlePrintCollaboratorLabel)
     */
    async printCollaboratorLabel(payload: {
        printerName: string;
        labelSize: string;
        copies?: number;
        collaboratorPublicId?: string | null;
        collaboratorName: string;
        registrationNumber?: string | null;
        cpf?: string | null;
        department?: string | null;
    }): Promise<PrintJobResult> {
        const labelSize = (payload.labelSize as LabelSizeType) || "50x30";
        const copies = payload.copies ?? 1;
        const ip = resolveIpFromPrinterName(payload.printerName);

        const zpl = buildCollaboratorZpl({
            labelSize,
            copies,
            collaboratorName: payload.collaboratorName,
            registrationNumber: payload.registrationNumber,
            cpf: payload.cpf,
            department: payload.department,
        });

        await postZplToZebraHttp(ip, zpl);

        return {
            printed: true,
            printer_name: payload.printerName,
            label_size: labelSize,
            copies,
            target_type: "collaborator",
        };
    },

    /**
     * Usado pelo printerSaga (handlePrintKeyLabels)
     */
    async printKeyLabels(
        payload: PrintKeyLabelsPayload
    ): Promise<PrintJobResult> {
        const ip = resolveIpFromPrinterName(payload.printer_name);
        const zpl = buildKeyLabelsZpl(payload);

        await postZplToZebraHttp(ip, zpl);

        return {
            printed: true,
            printer_name: payload.printer_name,
            label_size: payload.label_size,
            copies: payload.copies ?? 1,
            target_type: "key",
        };
    },
};