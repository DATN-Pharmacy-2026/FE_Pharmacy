import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppButton, AppCard, AppInput } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { authService } from '@services/auth/auth.service';
import { sendForgotPasswordEmail } from '@services/email/email.service';

const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [emailWarning, setEmailWarning] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage('');
    setEmailWarning('');
    setError('');

    if (!email) {
      setError('Please enter your email.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await authService.forgotPassword({ email });
      if (result.resetLink) {
        try {
          await sendForgotPasswordEmail({
            user_email: result.user?.email || email,
            full_name: result.user?.fullName || email,
            reset_link: result.resetLink,
            expires_at: result.expiresAt || '',
          });
          setMessage('Password reset email has been sent.');
        } catch (emailError) {
          console.error('Forgot password email failed', emailError);
          setMessage('Password reset request was created.');
          setEmailWarning('Email thong bao co the duoc gui cham hoac chua gui duoc.');
        }
      } else {
        setMessage('If the email exists, a password reset email will be sent.');
      }
    } catch (requestError: any) {
      const rawMessage = requestError?.response?.data?.message;
      const normalized = Array.isArray(rawMessage) ? rawMessage[0] : rawMessage;
      setError(typeof normalized === 'string' ? normalized : 'Cannot request password reset.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div data-testid="forgot-password-page" className="public-auth-page">
      <div className="public-auth-card">
        <AppCard className="w-full border-0 shadow-none">
          <div className="space-y-6">
            <div className="text-center">
              <div className="mx-auto h-12 w-12 bg-primary rounded-xl flex items-center justify-center text-primary-foreground font-bold text-2xl shadow-lg">
                P
              </div>
              <h1 className="mt-6 text-3xl font-extrabold text-foreground tracking-tight">Forgot password</h1>
              <p className="mt-2 text-sm text-muted-foreground">Enter your email to receive a reset link.</p>
            </div>

            <form className="space-y-6" onSubmit={submit}>
              <AppInput
                label="Email"
                id="forgot-password-email"
                data-testid="forgot-password-email-input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />

              <AppButton type="submit" data-testid="forgot-password-submit-button" className="h-12 w-full text-lg" loading={isLoading}>
                Send reset link
              </AppButton>
            </form>

            {message && <p data-testid="forgot-password-success-message" className="text-sm text-green-700">{message}</p>}
            {emailWarning && <p data-testid="forgot-password-email-warning" className="text-sm text-amber-700">{emailWarning}</p>}
            {error && <p data-testid="forgot-password-error-message" className="text-sm text-destructive">{error}</p>}

            <p className="text-center text-sm text-muted-foreground">
              Remember your password?{' '}
              <Link className="font-semibold text-primary hover:underline" to={ROUTE_PATHS.LOGIN}>
                Log in
              </Link>
            </p>
          </div>
        </AppCard>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
