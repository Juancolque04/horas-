import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatCurrencyARS } from "@/lib/money";
import {
  formatDateDisplay,
  formatDuration,
  formatTimeDisplay,
} from "@/lib/dates";
import type { OvertimeListItem } from "@/features/overtime/queries";

export function buildOvertimePdf(params: {
  fullName: string;
  from: string;
  to: string;
  items: OvertimeListItem[];
}) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 40;

  doc.setFontSize(18);
  doc.text("Horas+", margin, 50);
  doc.setFontSize(11);
  doc.setTextColor(80);
  doc.text("Registro personal de horas extras", margin, 68);
  doc.setTextColor(20);
  doc.text(`Usuario: ${params.fullName}`, margin, 96);
  doc.text(
    `Período: ${formatDateDisplay(params.from)} — ${formatDateDisplay(params.to)}`,
    margin,
    112,
  );
  doc.text(`Generado: ${formatDateDisplay(new Date())}`, margin, 128);

  const totalMinutes = params.items.reduce((s, i) => s + i.duration_minutes, 0);
  const totalCents = params.items.reduce((s, i) => s + i.amount_cents, 0);
  const pendingCents = params.items
    .filter((i) => !i.is_paid)
    .reduce((s, i) => s + i.amount_cents, 0);

  doc.text(`Jornadas: ${params.items.length}`, margin, 152);
  doc.text(`Horas: ${formatDuration(totalMinutes)}`, margin, 168);
  doc.text(`Generado: ${formatCurrencyARS(totalCents)}`, margin, 184);
  doc.text(`Pendiente: ${formatCurrencyARS(pendingCents)}`, margin, 200);

  autoTable(doc, {
    startY: 220,
    head: [["Fecha", "Horario", "Duración", "Motivo", "Importe", "Estado"]],
    body: params.items.map((item) => [
      formatDateDisplay(item.work_date),
      `${formatTimeDisplay(item.start_at)}-${formatTimeDisplay(item.end_at)}`,
      formatDuration(item.duration_minutes),
      item.reason.slice(0, 40),
      formatCurrencyARS(item.amount_cents),
      item.is_paid ? "Cobrada" : "Pendiente",
    ]),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [79, 70, 229] },
    margin: { left: margin, right: margin },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(
      "Registro personal. No constituye comprobante oficial de liquidación salarial.",
      margin,
      doc.internal.pageSize.getHeight() - 28,
    );
    doc.text(
      `Página ${i} de ${pageCount}`,
      doc.internal.pageSize.getWidth() - margin - 70,
      doc.internal.pageSize.getHeight() - 28,
    );
  }

  return doc.output("arraybuffer");
}
