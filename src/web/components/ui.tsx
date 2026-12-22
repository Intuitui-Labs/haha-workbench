import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

export function Button({
  variant = 'default',
  active = false,
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'default' | 'primary' | 'ghost' | 'icon';
  active?: boolean;
}) {
  const classes = [
    'ui-btn',
    variant === 'primary' ? 'ui-btn-primary' : '',
    variant === 'ghost' ? 'ui-btn-ghost' : '',
    variant === 'icon' ? 'ui-btn-icon' : '',
    active ? 'is-active' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return <button type={type} className={classes} {...props} />;
}

export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`ui-select ${className}`.trim()} {...props} />;
}

export function Pill({
  tone = 'neutral',
  className = '',
  children,
}: {
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
  className?: string;
  children: ReactNode;
}) {
  return <span className={`ui-pill ui-pill-${tone} ${className}`.trim()}>{children}</span>;
}

export function Card({
  className = '',
  tone,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { tone?: 'info' | 'warn' | 'error' }) {
  const toneCls = tone ? `ui-card-${tone}` : '';
  return (
    <div className={`ui-card ${toneCls} ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function SectionHeading({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="ui-section-head">
      <h3 className="ui-section-title">{children}</h3>
      {aside}
    </div>
  );
}

export function ToggleRow({
  label,
  description,
  checked,
  disabled = false,
  onChange,
  ariaLabel,
  title,
  accessory,
}: {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  ariaLabel?: string;
  title?: string;
  accessory?: ReactNode;
}) {
  return (
    <div className={`ui-toggle-row${disabled ? ' is-disabled' : ''}`} title={title}>
      <label className="ui-toggle-main">
        <div className="ui-toggle-label">{label}</div>
        {description && <div className="ui-muted">{description}</div>}
      </label>
      <div className="ui-toggle-actions">
        {accessory}
        <input type="checkbox" checked={checked} disabled={disabled} onChange={onChange} aria-label={ariaLabel ?? label} />
      </div>
    </div>
  );
}

export function Drawer({
  open,
  title,
  side = 'left',
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  side?: 'left' | 'right';
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="ui-drawer-backdrop" onClick={onClose} role="presentation">
      <nav
        className={`ui-drawer ui-drawer-${side}`}
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ui-drawer-head">
          <h2 className="ui-drawer-title">{title}</h2>
          <Button variant="ghost" onClick={onClose} aria-label={`Close ${title}`}>
            ✕
          </Button>
        </div>
        <div className="ui-drawer-body">{children}</div>
      </nav>
    </div>
  );
}
