import { redirect } from "next/navigation";

/** Compat: el registro vive en el wizard de /horas. */
export default function RegistrarHorasPage() {
  redirect("/horas?nuevo=1");
}
