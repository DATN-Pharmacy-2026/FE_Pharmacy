import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { ROUTE_PATHS } from '@routes/route-paths';
import { AppButton, AppInput, AppCard, ErrorState } from '@components/common';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useTranslation } from 'react-i18next';
import { resolvePostLoginRoute } from '@utils/post-login-redirect';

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
    if (password.length < 6) {
      setLocalError(t('login.passwordMin'));
      return;
    }

    try {
      const user = await login({ username, password });
      const redirect = searchParams.get('redirect');
      if (redirect) {
        navigate(redirect);
        return;
      }

      navigate(resolvePostLoginRoute(user));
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

            <button type="button" className="text-sm font-semibold text-primary hover:underline">Forgot password? (Coming soon)</button>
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
