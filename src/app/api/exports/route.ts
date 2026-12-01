import { NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/auth/session";
import { listOvertimeEntries } from "@/features/overtime/queries";
import { buildOvertimeWorkbook } from "@/features/exports/excel";
import { buildOvertimePdf } from "@/features/exports/pdf";
import {
  endOfMonthISO,
  getTodayLocalDate,
  startOfMonthISO,
} from "@/lib/dates";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { profile } = await requireActiveUser();
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") === "pdf" ? "pdf" : "xlsx";
  const today = getTodayLocalDate();
  const from = searchParams.get("from") ?? startOfMonthISO(today);
  const to = searchParams.get("to") ?? endOfMonthISO(today);
  const status =
    (searchParams.get("status") as "all" | "pending" | "paid" | null) ?? "all";

  const { items } = await listOvertimeEntries({
    from,
    to,
    status,
    order: "asc",
    page: 1,
    pageSize: 1000,
  });

  const filenameBase = `horas-plus-${from.slice(0, 7)}`;

  if (format === "pdf") {
    const buffer = buildOvertimePdf({
      fullName: profile.full_name,
      from,
      to,
      items,
    });
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=\"${filenameBase}.pdf\"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const buffer = await buildOvertimeWorkbook({
    fullName: profile.full_name,
    from,
    to,
    items,
  });

  return new NextResponse(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename=\"${filenameBase}.xlsx\"`,
      "Cache-Control": "no-store",
    },
  });
}
