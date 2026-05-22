import React from 'react';
import LoginForm from '@components/auth/LoginForm';

const LoginPage: React.FC = () => {
  return (
    <div data-testid="login-page">
      <LoginForm />
    </div>
  );
};

export default LoginPage;

