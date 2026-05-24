import React from 'react';
import { NavLink } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useTranslation } from 'react-i18next';

const AccountNav: React.FC = () => {
  const { t } = useTranslation('public');
  const links = [
    { to: ROUTE_PATHS.MY_ACCOUNT, label: t('publicAccount.nav.profile') },
    { to: ROUTE_PATHS.MY_ORDERS, label: t('publicAccount.nav.orders') },
    { to: ROUTE_PATHS.WISHLIST, label: t('publicAccount.nav.wishlist') },
    { to: ROUTE_PATHS.MY_NOTIFICATIONS, label: t('publicAccount.nav.notifications') },
  ];

  return (
    <aside className="public-account-sidebar">
      <h2 className="mb-2 text-sm font-semibold text-slate-700">{t('publicAccount.title')}</h2>
      <nav className="public-account-nav">
        {links.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `public-account-nav-link ${isActive ? 'public-account-nav-link--active' : ''}`}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default AccountNav;
