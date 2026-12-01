import { redirect } from "next/navigation";

/** El cobro vive en Mis horas; esta ruta queda solo como redirección. */
export default function CobrosRedirectPage() {
  redirect("/horas");
}
