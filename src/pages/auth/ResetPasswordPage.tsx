import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AppButton, AppCard, AppInput } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { authService } from '@services/auth/auth.service';

const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = useMemo(() => searchParams.get('token') || '', [searchParams]);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!token) {
      setError('Reset token is missing.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Password confirmation does not match.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await authService.resetPassword({ token, newPassword });
      setMessage(result.message || 'Password reset successfully.');
      setTimeout(() => navigate(ROUTE_PATHS.LOGIN), 900);
    } catch (requestError: any) {
      const rawMessage = requestError?.response?.data?.message;
      const normalized = Array.isArray(rawMessage) ? rawMessage[0] : rawMessage;
      setError(typeof normalized === 'string' ? normalized : 'Cannot reset password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div data-testid="reset-password-page" className="public-auth-page">
      <div className="public-auth-card">
        <AppCard className="w-full border-0 shadow-none">
          <div className="space-y-6">
            <div className="text-center">
              <div className="mx-auto h-12 w-12 bg-primary rounded-xl flex items-center justify-center text-primary-foreground font-bold text-2xl shadow-lg">
                P
              </div>
              <h1 className="mt-6 text-3xl font-extrabold text-foreground tracking-tight">Reset password</h1>
              <p className="mt-2 text-sm text-muted-foreground">Set a new password for your account.</p>
            </div>

            <form className="space-y-6" onSubmit={submit}>
              <div className="space-y-4">
                <AppInput
                  label="New password"
                  id="reset-password-new"
                  data-testid="reset-password-new-input"
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
                <AppInput
                  label="Confirm password"
                  id="reset-password-confirm"
                  data-testid="reset-password-confirm-input"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </div>

              <AppButton type="submit" data-testid="reset-password-submit-button" className="h-12 w-full text-lg" loading={isLoading}>
                Reset password
              </AppButton>
            </form>

            {message && <p data-testid="reset-password-success-message" className="text-sm text-green-700">{message}</p>}
            {error && <p data-testid="reset-password-error-message" className="text-sm text-destructive">{error}</p>}

            <p className="text-center text-sm text-muted-foreground">
              Back to{' '}
              <Link className="font-semibold text-primary hover:underline" to={ROUTE_PATHS.LOGIN}>
                log in
              </Link>
            </p>
          </div>
        </AppCard>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
