import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRoutes from '@routes/index';
import { AuthProvider } from '@stores/auth.store';
import { BranchProvider } from '@stores/branch-context.store';
import BranchContextSync from '@components/context/BranchContextSync';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { ToastProvider } from '@stores/toast.store';
import { PublicSessionProvider } from '@stores/public-session.store';
import { CartProvider } from '@stores/cart.store';

const App: React.FC = () => {
  return (
    <ThemeProvider defaultTheme="system" storageKey="pharmacy_theme">
      <BrowserRouter>
        <AuthProvider>
          <BranchProvider>
            <PublicSessionProvider>
              <CartProvider>
                <ToastProvider>
                  <BranchContextSync>
                    <AppRoutes />
                  </BranchContextSync>
                </ToastProvider>
              </CartProvider>
            </PublicSessionProvider>
          </BranchProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
