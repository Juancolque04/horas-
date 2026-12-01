import { redirect } from "next/navigation";

export default function LegacyPasswordRedirect() {
  redirect("/cambiar-contrasena");
}
