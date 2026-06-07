import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { ROUTE_PATHS } from '@routes/route-paths';
import { AppButton, AppInput, AppCard, ErrorState } from '@components/common';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useTranslation } from 'react-i18next';
import type { AuthUser } from '@services/auth/auth.types';

type LoginPersona = 'customer' | 'employee' | 'admin';

const getRoleCodes = (user: AuthUser): string[] =>
  Array.isArray(user.roles)
    ? user.roles.map((role) => (typeof role === 'string' ? role : role.code)).filter(Boolean)
    : [];

const getPermissions = (user: AuthUser): string[] =>
  Array.isArray(user.permissions) ? user.permissions.filter(Boolean) : [];

const canAccessPersona = (user: AuthUser, persona: LoginPersona): boolean => {
  const roles = getRoleCodes(user);
  const permissions = getPermissions(user);
  const hasAnyRole = (values: string[]) => values.some((role) => roles.includes(role));
  const hasAnyPermission = (values: string[]) => values.some((permission) => permissions.includes(permission));

  if (persona === 'admin') {
    return Boolean(user.isSystemAdmin || user.access?.canAccessAdmin || hasAnyRole(['SUPER_ADMIN', 'ADMIN']) || hasAnyPermission(['*', 'admin.access']));
  }

  if (persona === 'employee') {
    return Boolean(
      user.access?.canAccessPos ||
        hasAnyRole(['EMPLOYEE', 'PHARMACIST', 'CASHIER', 'BRANCH_MANAGER', 'MANAGER', 'STAFF']) ||
        hasAnyPermission(['pos.access']),
    );
  }

  return hasAnyRole(['CUSTOMER']) || hasAnyPermission(['customer.order.view_self']);
};

const resolvePersonaRoute = (persona: LoginPersona): string => {
  if (persona === 'admin') return ROUTE_PATHS.ADMIN_DASHBOARD;
  if (persona === 'employee') return ROUTE_PATHS.POS_SALE;
  return ROUTE_PATHS.MY_ORDERS;
};

const resolveEffectivePersona = (user: AuthUser, selectedPersona: LoginPersona): LoginPersona => {
  if (canAccessPersona(user, 'admin')) return 'admin';
  return selectedPersona;
};

const canUseRedirectForPersona = (redirect: string, persona: LoginPersona): boolean => {
  if (persona === 'admin') return redirect.startsWith(ROUTE_PATHS.ADMIN);
  if (persona === 'employee') return redirect.startsWith(ROUTE_PATHS.POS);
  return !redirect.startsWith(ROUTE_PATHS.ADMIN) && !redirect.startsWith(ROUTE_PATHS.POS);
};

const LoginForm: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [persona, setPersona] = useState<LoginPersona>('customer');
  const [localError, setLocalError] = useState('');
  const { login, logout, isLoading, error: authError } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation(['auth', 'common']);
  const personaOptions: Array<{ value: LoginPersona; label: string; description: string }> = [
    {
      value: 'customer',
      label: t('login.persona.customer'),
      description: t('login.persona.customerDescription'),
    },
    {
      value: 'employee',
      label: t('login.persona.employee'),
      description: t('login.persona.employeeDescription'),
    },
    {
      value: 'admin',
      label: t('login.persona.admin'),
      description: t('login.persona.adminDescription'),
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');

    if (!username || !password) {
      setLocalError(t('common:states.error'));
      return;
    }
    if (password.length < 6) {
      setLocalError(t('login.passwordMin'));
      return;
    }

    try {
      const user = await login({ username, password });
      if (!canAccessPersona(user, persona)) {
        await logout();
        setLocalError(t(`login.personaDenied.${persona}`));
        return;
      }

      const effectivePersona = resolveEffectivePersona(user, persona);
      const redirect = searchParams.get('redirect');
      if (redirect && canUseRedirectForPersona(redirect, effectivePersona)) {
        navigate(redirect);
        return;
      }

      navigate(resolvePersonaRoute(effectivePersona));
    } catch {
      // Error is handled by AuthContext
    }
  };

  const displayError = localError || authError;

  return (
    <AppCard className="w-full border-0 shadow-none">
      <div className="space-y-6">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 bg-primary rounded-xl flex items-center justify-center text-primary-foreground font-bold text-2xl shadow-lg">
            P
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-foreground tracking-tight">
            {t('login.title')}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{t('login.subtitle')}</p>
        </div>

        {displayError && <ErrorState title={t('login.failedTitle')} message={displayError} className="p-0" />}

        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-foreground">{t('login.personaLabel')}</p>
              <p className="text-xs text-muted-foreground">{t('login.personaHint')}</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {personaOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={[
                    'rounded-lg border px-3 py-3 text-left transition',
                    persona === option.value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-background text-foreground hover:border-primary/50',
                  ].join(' ')}
                  aria-pressed={persona === option.value}
                  onClick={() => setPersona(option.value)}
                >
                  <span className="block text-sm font-semibold">{option.label}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{option.description}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <AppInput
              label={t('login.username')}
              id="username"
              data-testid="login-email-input"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t('login.username')}
            />

            <AppInput
              label={t('login.password')}
              id="password"
              data-testid="login-password-input"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="********"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Checkbox id="remember-me" />
              <Label htmlFor="remember-me" className="text-sm cursor-pointer">
                {t('login.rememberMe')}
              </Label>
            </div>

            <Link to={ROUTE_PATHS.FORGOT_PASSWORD} className="text-sm font-semibold text-primary hover:underline">{t('login.forgotPassword')}</Link>
          </div>

          <AppButton type="submit" data-testid="login-submit-button" className="w-full h-12 text-lg" loading={isLoading}>
            {isLoading ? t('login.loading') : t('login.submit')}
          </AppButton>

          <p className="text-center text-sm text-muted-foreground">
            {t('login.noAccount')}{' '}
            <Link to={ROUTE_PATHS.REGISTER} className="font-semibold text-primary hover:underline">
              {t('login.registerNow')}
            </Link>
          </p>
        </form>
      </div>
    </AppCard>
  );
};

export default LoginForm;
