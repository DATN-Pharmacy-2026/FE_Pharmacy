import React from 'react';
import { ActionIconButton } from './ActionIconButton';

interface RowActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode;
  label: string;
  variant?: 'default' | 'primary' | 'danger' | 'success';
  loading?: boolean;
}

export const RowActionButton: React.FC<RowActionButtonProps> = ({ icon, label, variant = 'default', loading, ...props }) => {
  return <ActionIconButton icon={icon} label={label} variant={variant} loading={loading} {...props} />;
};

