import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { ROUTE_PATHS } from '@routes/route-paths';
import { AppButton, AppInput, AppCard, ErrorState } from '@components/common';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useTranslation } from 'react-i18next';

const LoginForm: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const { login, isLoading, error: authError } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation(['auth', 'common']);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');

    if (!username || !password) {
      setLocalError(t('common:states.error'));
      return;
    }

    try {
      const user = await login({ username, password });
      const redirect = searchParams.get('redirect');
      if (redirect) {
        navigate(redirect);
        return;
      }

      const permissions = user.permissions ?? [];
      const canAdmin = Boolean(user.access?.canAccessAdmin) || user.isSystemAdmin || permissions.includes('*') || permissions.includes('admin.access');
      const canPos = Boolean(user.access?.canAccessPos) || user.isSystemAdmin || permissions.includes('*') || permissions.includes('pos.access');

      if (canAdmin) {
        navigate(ROUTE_PATHS.ADMIN_DASHBOARD);
        return;
      }
      if (canPos) {
        navigate(ROUTE_PATHS.POS);
        return;
      }
      navigate(ROUTE_PATHS.HOME);
    } catch (err) {
      // Error is handled by AuthContext
    }
  };

  const displayError = localError || authError;

  return (
    <AppCard className="w-full max-w-md mx-auto shadow-xl border-t-4 border-t-primary">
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

        {displayError && <ErrorState message={displayError} className="p-0" />}

        <form className="space-y-6" onSubmit={handleSubmit}>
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
                Remember me
              </Label>
            </div>

            <button type="button" className="text-sm font-semibold text-primary hover:underline">Forgot password?</button>
          </div>

          <AppButton type="submit" data-testid="login-submit-button" className="w-full h-12 text-lg" loading={isLoading}>
            {isLoading ? t('login.loading') : t('login.submit')}
          </AppButton>
        </form>
      </div>
    </AppCard>
  );
};

export default LoginForm;
