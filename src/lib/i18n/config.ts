export const DEFAULT_LANG = 'ru';
export const SUPPORTED_LANGS = ['ru', 'en'];
export const LANG_COOKIE = 'NEXT_LOCALE';

export type Lang = (typeof SUPPORTED_LANGS)[number];

export function isSupportedLang(lang: string): lang is Lang {
    return SUPPORTED_LANGS.includes(lang);
}
