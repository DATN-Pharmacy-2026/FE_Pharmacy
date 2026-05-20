import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppButton, AppCard, AppInput } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password) {
      setMessage('Vui long dien day du thong tin.');
      return;
    }
    localStorage.setItem('pharmacy_register_draft', JSON.stringify({ fullName, email }));
    setMessage('Dang ky thanh cong (demo). Vui long dang nhap.');
    setTimeout(() => navigate(ROUTE_PATHS.LOGIN), 700);
  };

  return (
    <div data-testid="register-page" className="public-auth-page">
      <AppCard className="public-auth-card">
        <h1 className="text-2xl font-bold">Dang ky tai khoan</h1>
        <form className="mt-4 space-y-3" onSubmit={submit}>
          <AppInput label="Ho va ten" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <AppInput label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <AppInput label="Mat khau" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <AppButton type="submit">Dang ky</AppButton>
        </form>
        {message && <p className="mt-2 text-sm text-slate-600">{message}</p>}
        <Link className="mt-3 inline-block text-sm underline" to={ROUTE_PATHS.LOGIN}>Da co tai khoan? Dang nhap</Link>
      </AppCard>
    </div>
  );
};

export default RegisterPage;
