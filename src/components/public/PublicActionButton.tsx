import React from 'react';

type PublicActionButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  loadingLabel?: string;
  block?: boolean;
};

const PublicActionButton: React.FC<PublicActionButtonProps> = ({
  children,
  className = '',
  loading = false,
  loadingLabel = 'Loading...',
  block = true,
  disabled,
  ...props
}) => {
  const classes = ['btn', 'btn--primary', 'public-pill-cta', block ? 'btn--block' : '', loading ? 'is-loading' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <button type="button" className={classes} disabled={disabled || loading} {...props}>
      {loading ? loadingLabel : children}
    </button>
  );
};

export default PublicActionButton;
