import React from 'react';
import LoginForm from '@components/auth/LoginForm';

const PosLoginPage: React.FC = () => {
  return (
    <div data-testid="pos-login-page" className="mx-auto max-w-md py-10">
      <LoginForm />
    </div>
  );
};

export default PosLoginPage;
