import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import viCommon from './locales/vi/common.json';
import viAuth from './locales/vi/auth.json';
import viNavigation from './locales/vi/navigation.json';
import viDashboard from './locales/vi/dashboard.json';
import viErrors from './locales/vi/errors.json';
import viCatalog from './locales/vi/catalog.json';
import viPos from './locales/vi/pos.json';
import viAdmin from './locales/vi/admin.json';
import viPublic from './locales/vi/public.json';

import enCatalog from './locales/en/catalog.json';
import enPos from './locales/en/pos.json';

const resources = {
  vi: {
    common: viCommon,
    auth: viAuth,
    navigation: viNavigation,
    dashboard: viDashboard,
    errors: viErrors,
    catalog: viCatalog,
    pos: viPos,
    admin: viAdmin,
    public: viPublic,
  },
  en: {
    catalog: enCatalog,
    pos: enPos,
  },
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'vi',
    supportedLngs: ['vi', 'en'],
    fallbackLng: 'vi',
    ns: ['common', 'auth', 'navigation', 'dashboard', 'errors', 'catalog', 'pos', 'admin', 'public'],
    defaultNS: 'common',
    fallbackNS: 'common',
    returnEmptyString: false,
    interpolation: {
      escapeValue: false,
    },
    debug: false,
  });

export default i18n;
