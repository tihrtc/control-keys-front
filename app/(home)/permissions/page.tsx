import { redirect } from "next/navigation";

export default function PermissionsRootPage() {
  redirect("/permissions/roles");
}