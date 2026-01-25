import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/auth/server';
import { ROUTES } from '@/lib/routes';

export default async function RootPage() {
    const session = await requireSession();
    redirect(session.authenticated ? ROUTES.dashboard : ROUTES.login);
}
