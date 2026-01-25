'use server';

import { redirect } from "next/navigation";
import { clearSession } from "@/lib/auth/session";
import { ROUTES } from "@/lib/routes";

export async function logoutAction() {
  await clearSession();
  redirect(ROUTES.login);
}

