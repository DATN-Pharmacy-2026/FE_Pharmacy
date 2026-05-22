import React from 'react';
import { NavLink } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';

const links = [
  { to: ROUTE_PATHS.MY_ACCOUNT, label: 'Ho so ca nhan' },
  { to: ROUTE_PATHS.MY_ORDERS, label: 'Don hang cua toi' },
  { to: ROUTE_PATHS.WISHLIST, label: 'San pham yeu thich' },
  { to: ROUTE_PATHS.MY_NOTIFICATIONS, label: 'Thong bao' },
];

const AccountNav: React.FC = () => {
  return (
    <aside className="public-account-sidebar">
      <h2 className="mb-2 text-sm font-semibold text-slate-700">Tai khoan</h2>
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
