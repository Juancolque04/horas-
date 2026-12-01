import ExcelJS from "exceljs";
import { formatCurrencyARS, centsToPesos } from "@/lib/money";
import { formatDuration, formatDateDisplay, formatTimeDisplay } from "@/lib/dates";
import type { OvertimeListItem } from "@/features/overtime/queries";

export async function buildOvertimeWorkbook(params: {
  fullName: string;
  from: string;
  to: string;
  items: OvertimeListItem[];
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Horas+";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Horas extras");
  sheet.columns = [
    { header: "Fecha", key: "date", width: 14 },
    { header: "Inicio", key: "start", width: 10 },
    { header: "Finalización", key: "end", width: 14 },
    { header: "Duración", key: "duration", width: 14 },
    { header: "Motivo", key: "reason", width: 36 },
    { header: "Tarifa", key: "rate", width: 14 },
    { header: "Importe", key: "amount", width: 14 },
    { header: "Estado", key: "status", width: 12 },
    { header: "Fecha cobro", key: "paidAt", width: 14 },
  ];

  sheet.insertRow(1, ["Horas+ — Registro personal de horas extras"]);
  sheet.insertRow(2, [`Usuario: ${sanitizeCell(params.fullName)}`]);
  sheet.insertRow(3, [
    `Período: ${formatDateDisplay(params.from)} — ${formatDateDisplay(params.to)}`,
  ]);
  sheet.insertRow(4, [`Generado: ${formatDateDisplay(new Date())}`]);
  sheet.insertRow(5, []);

  const headerRow = sheet.getRow(6);
  headerRow.font = { bold: true };

  for (const item of params.items) {
    sheet.addRow({
      date: formatDateDisplay(item.work_date),
      start: formatTimeDisplay(item.start_at),
      end: formatTimeDisplay(item.end_at),
      duration: formatDuration(item.duration_minutes),
      reason: sanitizeCell(item.reason),
      rate: centsToPesos(item.hourly_rate_snapshot_cents),
      amount: centsToPesos(item.amount_cents),
      status: item.is_paid ? "Cobrada" : "Pendiente",
      paidAt: item.payment_date ? formatDateDisplay(item.payment_date) : "",
    });
  }

  const totalMinutes = params.items.reduce((s, i) => s + i.duration_minutes, 0);
  const totalCents = params.items.reduce((s, i) => s + i.amount_cents, 0);
  sheet.addRow([]);
  sheet.addRow({
    date: "TOTALES",
    duration: formatDuration(totalMinutes),
    amount: centsToPesos(totalCents),
  });
  sheet.addRow([]);
  sheet.addRow([
    "Aclaración: registro personal. No constituye comprobante oficial de liquidación salarial.",
  ]);

  // Prevent formula injection
  sheet.eachRow((row) => {
    row.eachCell((cell) => {
      if (typeof cell.value === "string" && /^[=+\-@]/.test(cell.value)) {
        cell.value = `'${cell.value}`;
      }
    });
  });

  void formatCurrencyARS;
  return workbook.xlsx.writeBuffer();
}

function sanitizeCell(value: string) {
  const trimmed = value.trim();
  if (/^[=+\-@]/.test(trimmed)) return `'${trimmed}`;
  return trimmed;
}
