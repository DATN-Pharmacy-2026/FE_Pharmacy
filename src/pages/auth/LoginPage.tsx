import React from 'react';
import LoginForm from '@components/auth/LoginForm';

const LoginPage: React.FC = () => {
  return (
    <div data-testid="login-page" className="public-auth-page">
      <div className="public-auth-card">
        <LoginForm />
      </div>
    </div>
  );
};

export default LoginPage;

