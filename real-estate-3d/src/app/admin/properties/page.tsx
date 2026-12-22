import { redirect } from "next/navigation";

export default function AdminPropertiesRedirectPage() {
  redirect("/admin?tab=PROPERTIES");
}
