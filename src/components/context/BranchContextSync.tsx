import React, { useEffect } from 'react';
import { useAuth } from '@hooks/useAuth';
import { useBranchContext } from '@hooks/useBranchContext';

/**
 * Synchronizes the branch and warehouse context with the authenticated user.
 */
const BranchContextSync: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const { initializeFromUser, clearContext, isReady } = useBranchContext();

  useEffect(() => {
    if (isAuthenticated && user) {
      void initializeFromUser(user);
    } else if (!isAuthenticated) {
      clearContext();
    }
  }, [isAuthenticated, user, initializeFromUser, clearContext]);

  return <>{children}</>;
};

export default BranchContextSync;
