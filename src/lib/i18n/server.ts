import { cookies, headers } from 'next/headers';
import { configureI18n, i18n } from './index';
import { DEFAULT_LANG, LANG_COOKIE, isSupportedLang } from './config';

export async function getServerI18N() {
    const cookieStore = await cookies();
    const langCookie = cookieStore.get(LANG_COOKIE)?.value;

    // 1. Try cookie
    if (langCookie && isSupportedLang(langCookie)) {
        configureI18n(langCookie);
        return i18n;
    }

    // 2. Try header (simple check for now)
    const headerStore = await headers();
    const acceptLang = headerStore.get('accept-language');
    // TODO: proper parsing of accept-language if needed, for now fallback to default

    configureI18n(DEFAULT_LANG);
    return i18n;
}
