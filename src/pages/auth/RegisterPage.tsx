import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppButton, AppCard, AppInput } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { authService } from '@services/auth/auth.service';
import { sendRegisterSuccessEmail } from '@services/email/email.service';

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [emailWarning, setEmailWarning] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setEmailWarning('');
    if (!fullName || !email || !password) {
      setMessage('Vui lòng điền đầy đủ thông tin');
      return;
    }
    if (password.length < 6) {
      setMessage('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    setIsLoading(true);
    try {
      const result = await authService.register({ fullName, email, password });
      try {
        await sendRegisterSuccessEmail({
          full_name: result.user?.fullName || fullName,
          user_email: result.user?.email || email,
          created_at: new Date().toISOString(),
        });
      } catch (emailError) {
        console.error('Register success email failed', emailError);
        setEmailWarning('Email thong bao co the duoc gui cham hoac chua gui duoc.');
      }
      setMessage(result.message || 'Đăng ký thành công. Vui lòng đăng nhập');
      setTimeout(() => navigate(ROUTE_PATHS.LOGIN), 900);
    } catch (error: any) {
      const rawMessage = error?.response?.data?.message;
      const normalized = Array.isArray(rawMessage) ? rawMessage[0] : rawMessage;
      setMessage(typeof normalized === 'string' ? normalized : 'Đăng ký thất bại');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div data-testid="register-page" className="public-auth-page">
      <div className="public-auth-card">
        <AppCard className="w-full border-0 shadow-none">
          <div className="space-y-6">
            <div className="text-center">
              <div className="mx-auto h-12 w-12 bg-primary rounded-xl flex items-center justify-center text-primary-foreground font-bold text-2xl shadow-lg">
                P
              </div>
              <h1 className="mt-6 text-3xl font-extrabold text-foreground tracking-tight">Đăng ký tài khoản</h1>
              <p className="mt-2 text-sm text-muted-foreground">Tạo tài khoản để mua hàng và theo dõi đơn hàng</p>
            </div>

            <form className="space-y-6" onSubmit={submit}>
              <div className="space-y-4">
                <AppInput label="Họ và tên" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                <AppInput label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <AppInput label="Mật khẩu" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>

              <AppButton type="submit" className="h-12 w-full text-lg" loading={isLoading}>
                Đăng ký
              </AppButton>
            </form>

            {message && <p className="text-sm text-slate-600">{message}</p>}
            {emailWarning && <p data-testid="register-email-warning" className="text-sm text-amber-700">{emailWarning}</p>}

            <p className="text-center text-sm text-muted-foreground">
              Đã có tài khoản?{' '}
              <Link className="font-semibold text-primary hover:underline" to={ROUTE_PATHS.LOGIN}>
                Đăng nhập
              </Link>
            </p>
          </div>
        </AppCard>
      </div>
    </div>
  );
};

export default RegisterPage;
