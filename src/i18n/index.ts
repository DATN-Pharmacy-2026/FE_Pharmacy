import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Import vi
import viCommon from './locales/vi/common.json';
import viAuth from './locales/vi/auth.json';
import viNavigation from './locales/vi/navigation.json';
import viDashboard from './locales/vi/dashboard.json';
import viErrors from './locales/vi/errors.json';
import viCatalog from './locales/vi/catalog.json';
import viPos from './locales/vi/pos.json';
import viAdmin from './locales/vi/admin.json';
import viPublic from './locales/vi/public.json';

// Import en
import enCommon from './locales/en/common.json';
import enAuth from './locales/en/auth.json';
import enNavigation from './locales/en/navigation.json';
import enDashboard from './locales/en/dashboard.json';
import enErrors from './locales/en/errors.json';
import enCatalog from './locales/en/catalog.json';
import enPos from './locales/en/pos.json';
import enAdmin from './locales/en/admin.json';
import enPublic from './locales/en/public.json';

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
    common: enCommon,
    auth: enAuth,
    navigation: enNavigation,
    dashboard: enDashboard,
    errors: enErrors,
    catalog: enCatalog,
    pos: enPos,
    admin: enAdmin,
    public: enPublic,
  },
};

const languageDetector = new LanguageDetector();
languageDetector.addDetector({
  name: 'pharmacyDetector',
  lookup(options) {
    let lang = localStorage.getItem('pharmacy_language');
    if (!lang) {
      lang = 'vi'; // Default to vi
    }
    return lang;
  },
  cacheUserLanguage(lng, options) {
    localStorage.setItem('pharmacy_language', lng);
  }
});

i18n
  .use(languageDetector)
  .use(initReactI18next)
  .init({
    resources,
    supportedLngs: ['vi', 'en'],
    fallbackLng: 'vi',
    ns: ['common', 'auth', 'navigation', 'dashboard', 'errors', 'catalog', 'pos', 'admin', 'public'],
    defaultNS: 'common',
    fallbackNS: 'common',
    returnEmptyString: false,
    interpolation: {
      escapeValue: false, // React already safes from xss
    },
    detection: {
      order: ['pharmacyDetector'],
      caches: ['localStorage'],
    },
    debug: false,
  });

export default i18n;
