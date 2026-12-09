import React from 'react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...props
}) {
  const variantClass =
    variant === 'primary'
      ? 'ui-btn-primary'
      : variant === 'ghost'
        ? 'ui-btn-ghost'
        : variant === 'danger'
          ? 'ui-btn-danger'
          : variant === 'outline-danger'
            ? 'ui-btn-outline-danger'
            : 'ui-btn-secondary';
  const sizeClass =
    size === 'sm' ? 'ui-btn-sm' : size === 'icon' ? 'ui-btn-icon' : '';

  return (
    <button
      type={type}
      className={`ui-btn ${variantClass} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ className = '', children, ...props }) {
  return (
    <div className={`ui-card ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function Badge({ variant = 'default', className = '', children }) {
  return (
    <span className={`ui-badge ui-badge-${variant} ${className}`.trim()}>
      {children}
    </span>
  );
}

export function Switch({ checked, onChange, label, description }) {
  return (
    <label className="ui-switch-row">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`ui-switch ${checked ? 'checked' : ''}`}
      >
        <span className="ui-switch-thumb" />
      </button>
      {(label || description) && (
        <span className="ui-switch-text">
          {label && <span className="ui-switch-label">{label}</span>}
          {description && <span className="ui-switch-desc">{description}</span>}
        </span>
      )}
    </label>
  );
}

export function PageHeader({ title, description, actions, breadcrumbs }) {
  return (
    <header className="ui-page-header">
      <div className="ui-page-header-left">
        {breadcrumbs && <div className="ui-breadcrumbs">{breadcrumbs}</div>}
        <h1 className="ui-page-title">{title}</h1>
        {description && <p className="ui-page-desc">{description}</p>}
      </div>
      {actions && <div className="ui-page-actions">{actions}</div>}
    </header>
  );
}

export function Breadcrumb({ items }) {
  return (
    <nav className="ui-breadcrumbs" aria-label="Breadcrumb">
      {items.map((item, idx) => (
        <React.Fragment key={item.label}>
          {idx > 0 && <ChevronRight size={14} className="ui-breadcrumb-sep" />}
          {item.onClick ? (
            <button
              type="button"
              className="ui-breadcrumb-link"
              onClick={item.onClick}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ) : (
            <span className="ui-breadcrumb-current">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function Accordion({ title, count, open, onToggle, children }) {
  return (
    <div className="ui-accordion">
      <button
        type="button"
        className="ui-accordion-trigger"
        onClick={onToggle}
        aria-expanded={open}
      >
        <span>
          {title}
          {count !== undefined && (
            <span className="ui-accordion-count">({count})</span>
          )}
        </span>
        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
      </button>
      {open && <div className="ui-accordion-body">{children}</div>}
    </div>
  );
}

export function Dialog({ title, onClose, size = 'md', children, footer }) {
  return (
    <div className="ui-dialog-backdrop" onClick={onClose}>
      <div
        className={`ui-dialog ui-dialog-${size}`}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ui-dialog-header">
          <h3 className="ui-dialog-title">{title}</h3>
          {onClose && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close"
            >
              <X size={16} />
            </Button>
          )}
        </div>
        <div className="ui-dialog-body">{children}</div>
        {footer && <div className="ui-dialog-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function Separator({ className = '' }) {
  return <hr className={`ui-separator ${className}`.trim()} />;
}
