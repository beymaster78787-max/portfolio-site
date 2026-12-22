import { redirect } from "next/navigation";

export default function AdminBannerRedirectPage() {
  redirect("/admin?tab=BANNER");
}
