import { I18N } from '@gravity-ui/i18n';
import { DEFAULT_LANG, Lang } from './config';

// RU Keysets
import ruSidebar from '@/i18n/keysets/ru/sidebar.json';
import ruRightRail from '@/i18n/keysets/ru/right_rail.json';
import ruUsers from '@/i18n/keysets/ru/users.json';
import ruCommon from '@/i18n/keysets/ru/common.json';
import ruLists from '@/i18n/keysets/ru/lists.json';
import ruIntegrations from '@/i18n/keysets/ru/integrations.json';
import ruLoyalty from '@/i18n/keysets/ru/loyalty.json';

// EN Keysets
import enSidebar from '@/i18n/keysets/en/sidebar.json';
import enRightRail from '@/i18n/keysets/en/right_rail.json';
import enUsers from '@/i18n/keysets/en/users.json';
import enCommon from '@/i18n/keysets/en/common.json';
import enLists from '@/i18n/keysets/en/lists.json';
import enIntegrations from '@/i18n/keysets/en/integrations.json';
import enLoyalty from '@/i18n/keysets/en/loyalty.json';

export const i18n = new I18N({
    lang: DEFAULT_LANG,
    fallbackLang: DEFAULT_LANG,
});

// Load keysets immediately
i18n.registerKeysets('ru', {
    sidebar: ruSidebar,
    right_rail: ruRightRail,
    users: ruUsers,
    common: ruCommon,
    lists: ruLists,
    integrations: ruIntegrations,
    loyalty: ruLoyalty,
});

i18n.registerKeysets('en', {
    sidebar: enSidebar,
    right_rail: enRightRail,
    users: enUsers,
    common: enCommon,
    lists: enLists,
    integrations: enIntegrations,
    loyalty: enLoyalty,
});

export function configureI18n(lang: Lang) {
    i18n.setLang(lang);
}
