const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFile } = require("child_process");

const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "10mb" }));

function sanitizeText(text) {
  return String(text || "")
    .replace(/[\^~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function listWindowsPrinters() {
  return new Promise((resolve) => {
    execFile(
      "powershell.exe",
      [
        "-NoProfile",
        "-Command",
        "Get-Printer | Select-Object Name, Default | ConvertTo-Json",
      ],
      { windowsHide: true },
      (err, stdout) => {
        if (err || !stdout.trim()) return resolve([]);
        try {
          const parsed = JSON.parse(stdout);
          const list = Array.isArray(parsed) ? parsed : [parsed];
          resolve(
            list
              .filter((p) => p && p.Name)
              .map((p) => ({
                name: String(p.Name),
                isDefault: Boolean(p.Default),
              }))
          );
        } catch {
          resolve([]);
        }
      }
    );
  });
}

function sendRawToWindowsPrinter(printerName, rawPayload) {
  return new Promise((resolve, reject) => {
    const tmpFile = path.join(os.tmpdir(), `zd230_label_${Date.now()}.prn`);
    fs.writeFileSync(tmpFile, rawPayload, "utf8");

    const psScript = `
$printerName = $env:TARGET_PRINTER
$filePath = $env:RAW_FILE_PATH

Add-Type -TypeDefinition @"
using System;
using System.IO;
using System.Runtime.InteropServices;

public class RawPrinterHelper {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Ansi)]
    public class DOCINFOA {
        [MarshalAs(UnmanagedType.LPStr)] public string pDocName;
        [MarshalAs(UnmanagedType.LPStr)] public string pOutputFile;
        [MarshalAs(UnmanagedType.LPStr)] public string pDataType;
    }

    [DllImport("winspool.Drv", EntryPoint = "OpenPrinterA", SetLastError = true, CharSet = CharSet.Ansi, ExactSpelling = true)]
    public static extern bool OpenPrinter([MarshalAs(UnmanagedType.LPStr)] string szPrinter, out IntPtr hPrinter, IntPtr pd);

    [DllImport("winspool.Drv", EntryPoint = "ClosePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool ClosePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "StartDocPrinterA", SetLastError = true, CharSet = CharSet.Ansi, ExactSpelling = true)]
    public static extern bool StartDocPrinter(IntPtr hPrinter, Int32 level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOA di);

    [DllImport("winspool.Drv", EntryPoint = "EndDocPrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool EndDocPrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "StartPagePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool StartPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "EndPagePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool EndPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "WritePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool WritePrinter(IntPtr hPrinter, IntPtr pBytes, Int32 dwCount, out Int32 dwWritten);

    public static bool SendFileToPrinter(string szPrinterName, string szFileName) {
        byte[] bytes = File.ReadAllBytes(szFileName);
        IntPtr pUnmanagedBytes = Marshal.AllocCoTaskMem(bytes.Length);
        Marshal.Copy(bytes, 0, pUnmanagedBytes, bytes.Length);
        IntPtr hPrinter = IntPtr.Zero;
        DOCINFOA di = new DOCINFOA();
        di.pDocName = "Zebra ZD230 Label";
        di.pDataType = "RAW";
        bool success = false;

        if (OpenPrinter(szPrinterName.Normalize(), out hPrinter, IntPtr.Zero)) {
            if (StartDocPrinter(hPrinter, 1, di)) {
                if (StartPagePrinter(hPrinter)) {
                    int dwWritten = 0;
                    success = WritePrinter(hPrinter, pUnmanagedBytes, bytes.Length, out dwWritten);
                    EndPagePrinter(hPrinter);
                }
                EndDocPrinter(hPrinter);
            }
            ClosePrinter(hPrinter);
        }
        Marshal.FreeCoTaskMem(pUnmanagedBytes);
        return success;
    }
}
"@

$ok = [RawPrinterHelper]::SendFileToPrinter($printerName, $filePath)
if (-not $ok) { exit 1 }
`;

    execFile(
      "powershell.exe",
      ["-NoProfile", "-Command", psScript],
      {
        windowsHide: true,
        env: {
          ...process.env,
          TARGET_PRINTER: printerName,
          RAW_FILE_PATH: tmpFile,
        },
      },
      (err, _stdout, stderr) => {
        fs.unlink(tmpFile, () => {});
        if (err) {
          return reject(
            new Error(stderr || err.message || "Falha no envio RAW para a Zebra ZD230.")
          );
        }
        resolve();
      }
    );
  });
}

// ZPL II calibrado para Zebra ZD230 (203 DPI = 8 dots/mm)
function buildZd230Zpl({
  labelSize = "50x30",
  collaboratorName,
  registrationNumber,
  cpf,
  department,
  qrValue,
}) {
  const presets = {
    "50x30": {
      pw: 400, // 50mm * 8
      ll: 240, // 30mm * 8
      qrX: 16,
      qrY: 20,
      mag: 5, // Tamanho do módulo QR (~150x150 dots)
      textX: 175,
      nameFont: 23,
      infoFont: 19,
      deptFont: 17,
      nameY: 24,
      stepY: 26,
    },
    "60x40": {
      pw: 480, // 60mm * 8
      ll: 320, // 40mm * 8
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
      pw: 640, // 80mm * 8
      ll: 400, // 50mm * 8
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

  const cfg = presets[labelSize] || presets["50x30"];
  const textWidth = Math.max(120, cfg.pw - cfg.textX - 16);

  const name = sanitizeText(collaboratorName).toUpperCase();
  const reg = sanitizeText(registrationNumber);
  const cleanCpf = sanitizeText(cpf);
  const dept = sanitizeText(department).toUpperCase();
  const qrData = sanitizeText(qrValue);

  const lines = [
    "^XA",
    "^CI28", // UTF-8 nativo na ZD230 (suporta acentos e ç)
    `^PW${cfg.pw}`,
    `^LL${cfg.ll}`,
    "^LH0,0",
    // QR Code (Modelo 2, Correção de erro M, Automatic mode)
    `^FO${cfg.qrX},${cfg.qrY}^BQN,2,${cfg.mag}^FDMA,${qrData}^FS`,
    // Nome do colaborador (até 2 linhas)
    `^FO${cfg.textX},${cfg.nameY}^A0N,${cfg.nameFont},${cfg.nameFont}^FB${textWidth},2,2,L,0^FD${name}^FS`,
  ];

  let currentY = cfg.nameY + cfg.nameFont * 2 + 12;

  if (reg) {
    lines.push(
      `^FO${cfg.textX},${currentY}^A0N,${cfg.infoFont},${cfg.infoFont}^FDMat: ${reg}^FS`
    );
    currentY += cfg.stepY;
  }

  if (cleanCpf) {
    lines.push(
      `^FO${cfg.textX},${currentY}^A0N,${cfg.infoFont},${cfg.infoFont}^FDCPF: ${cleanCpf}^FS`
    );
    currentY += cfg.stepY;
  }

  if (dept) {
    lines.push(
      `^FO${cfg.textX},${currentY}^A0N,${cfg.deptFont},${cfg.deptFont}^FB${textWidth},1,0,L,0^FD${dept}^FS`
    );
  }

  lines.push("^PQ1,0,1,Y");
  lines.push("^XZ");

  return lines.join("\r\n") + "\r\n";
}

app.get("/printers", async (_req, res) => {
  const printers = await listWindowsPrinters();
  res.json({ printers });
});

app.post("/print-label", async (req, res) => {
  try {
    const {
      printerName,
      labelSize = "50x30",
      collaboratorName,
      registrationNumber,
      cpf,
      department,
    } = req.body;

    if (!printerName) {
      return res.status(400).json({ message: "Nenhuma impressora selecionada." });
    }

    // Dado que será lido pelo leitor óptico na tela de movimentação de chaves
    const cpfDigits = String(cpf || "").replace(/\D/g, "");
    const qrValue =
      cpfDigits.length === 11
        ? cpfDigits
        : String(registrationNumber || collaboratorName || "").trim();

    if (!qrValue) {
      return res.status(400).json({
        message: "Colaborador sem CPF ou matrícula para gerar o QR Code.",
      });
    }

    const zpl = buildZd230Zpl({
      labelSize,
      collaboratorName,
      registrationNumber,
      cpf,
      department,
      qrValue,
    });

    await sendRawToWindowsPrinter(printerName, zpl);
    res.json({ ok: true });
  } catch (err) {
    console.error("[ZD230 Print Agent] Erro:", err);
    res.status(500).json({ message: err.message });
  }
});

const PORT = 9123;
const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`[Print Agent ZD230] Ativo em http://localhost:${PORT}`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.log(`[Print Agent ZD230] Porta ${PORT} já está em uso.`);
  } else {
    console.error("[Print Agent ZD230] Erro:", err.message);
  }
});