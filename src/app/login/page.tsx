import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/server";
import { ROUTES } from "@/lib/routes";
import LoginForm from "./login-form";

export default async function LoginPage() {
    const session = await requireSession();
    if (session.authenticated) {
        redirect(ROUTES.dashboard);
    }
    return <LoginForm />;
}
