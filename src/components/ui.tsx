import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "./Icon";
import { playSound } from "../lib/sound";
import { useStore } from "../state/store";

/* --------------------------------- Button ---------------------------------- */
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "soft";
  size?: "sm" | "md" | "lg";
  icon?: IconName;
  iconAfter?: IconName;
  full?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  icon,
  iconAfter,
  full,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={`btn btn-${variant} btn-${size} ${full ? "btn-full" : ""} ${className}`} {...rest}>
      {icon ? <Icon name={icon} size={size === "lg" ? 20 : 18} /> : null}
      {children ? <span>{children}</span> : null}
      {iconAfter ? <Icon name={iconAfter} size={size === "lg" ? 20 : 18} /> : null}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  size = "md",
  variant = "ghost",
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconName;
  label: string;
  size?: "sm" | "md" | "lg";
  variant?: "ghost" | "secondary" | "danger" | "primary";
}) {
  return (
    <button
      type="button"
      className={`icon-btn icon-btn-${variant} icon-btn-${size} ${className}`}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon name={icon} size={size === "lg" ? 22 : size === "sm" ? 16 : 19} />
    </button>
  );
}

/* ---------------------------------- Card ----------------------------------- */
export function Card({
  children,
  className = "",
  title,
  subtitle,
  action,
  as = "section",
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  as?: "section" | "div" | "article";
  ariaLabel?: string;
}) {
  const Tag = as;
  return (
    <Tag className={`card ${className}`} aria-label={ariaLabel}>
      {title || action ? (
        <div className="card-head">
          <div>
            {title ? <h2 className="card-title">{title}</h2> : null}
            {subtitle ? <p className="card-subtitle">{subtitle}</p> : null}
          </div>
          {action ? <div className="card-action">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </Tag>
  );
}

/* --------------------------------- Badge ----------------------------------- */
export function Badge({
  children,
  tone = "neutral",
  icon,
  className = "",
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "good" | "warn" | "bad" | "info";
  icon?: IconName;
  className?: string;
}) {
  return (
    <span className={`badge badge-${tone} ${className}`}>
      {icon ? <Icon name={icon} size={13} /> : null}
      {children}
    </span>
  );
}

/* --------------------------------- Fields ---------------------------------- */
export function Field({
  label,
  hint,
  htmlFor,
  children,
  className = "",
}: {
  label: ReactNode;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`field ${className}`}>
      <label htmlFor={htmlFor} className="field-label">{label}</label>
      {children}
      {hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: ReactNode;
  disabled?: boolean;
  id?: string;
}) {
  return (
    <div className={`toggle-row ${disabled ? "is-disabled" : ""}`}>
      <div className="toggle-copy">
        <span className="toggle-label" id={id ? `${id}-label` : undefined}>{label}</span>
        {description ? <span className="toggle-desc">{description}</span> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id ? `${id}-label` : undefined}
        aria-label={id ? undefined : label}
        className={`switch ${checked ? "is-on" : ""}`}
        onClick={() => {
          playSound(checked ? "toggleOff" : "toggleOn");
          onChange(!checked);
        }}
        disabled={disabled}
      >
        <span className="switch-knob" />
      </button>
    </div>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className={`checkbox-row ${disabled ? "is-disabled" : ""}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
      />
      <span className="checkbox-box" aria-hidden="true"><Icon name="check" size={13} /></span>
      <span className="checkbox-copy">
        <span className="checkbox-label">{label}</span>
        {description ? <span className="checkbox-desc">{description}</span> : null}
      </span>
    </label>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className = "",
}: {
  value: T;
  options: { value: T; label: string; icon?: IconName }[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div className={`segmented ${className}`} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          className={`segmented-item ${value === option.value ? "is-active" : ""}`}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.icon ? <Icon name={option.icon} size={15} /> : null}
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  );
}

/* --------------------------------- Avatar ---------------------------------- */
export function Avatar({
  initials,
  name,
  size = "md",
  tone = "accent",
}: {
  initials: string;
  name?: string;
  size?: "sm" | "md" | "lg";
  tone?: "accent" | "teal" | "amber" | "pink";
}) {
  return (
    <span className={`avatar avatar-${size} avatar-${tone}`} aria-hidden={!name} aria-label={name} title={name}>
      {initials}
    </span>
  );
}

/* -------------------------------- Progress --------------------------------- */
export function ProgressBar({
  value,
  max = 100,
  label,
  tone,
  showValue = false,
}: {
  value: number;
  max?: number;
  label?: string;
  tone?: "good" | "warn" | "bad" | "accent" | "teal";
  showValue?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  const resolved = tone ?? (pct >= 80 ? "good" : pct >= 60 ? "warn" : "bad");
  return (
    <div className="progress-wrap">
      <div
        className={`progress progress-${resolved}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label ?? `${pct}% complete`}
      >
        <span className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      {showValue ? <span className="progress-value">{pct}%</span> : null}
    </div>
  );
}

export function Ring({
  value,
  size = 118,
  stroke = 12,
  label,
  tone = "accent",
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  tone?: "accent" | "good" | "teal";
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, value)) / 100) * circumference;
  return (
    <div className={`ring ring-${tone}`} style={{ width: size, height: size }} role="img" aria-label={label ?? `${value}%`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={radius} className="ring-track" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          className="ring-fill"
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-label">
        <strong>{value}%</strong>
        <span>complete</span>
      </div>
    </div>
  );
}

/* -------------------------------- Bar chart -------------------------------- */
export function BarChart({
  data,
  unit = "min",
  label,
  highlightLast = false,
  height = 150,
}: {
  data: { label: string; value: number }[];
  unit?: string;
  label: string;
  highlightLast?: boolean;
  height?: number;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="bar-chart" role="img" aria-label={label} style={{ height }}>
      {data.map((item, index) => {
        const pct = Math.round((item.value / max) * 100);
        return (
          <div className="bar-col" key={`${item.label}-${index}`} title={`${item.label}: ${item.value} ${unit}`}>
            <span className="bar-value">{item.value ? `${item.value}` : ""}</span>
            <div className="bar-track">
              <div
                className={`bar-fill ${highlightLast && index === data.length - 1 ? "is-highlight" : ""}`}
                style={{ height: `${Math.max(item.value ? 6 : 2, pct)}%` }}
              />
            </div>
            <span className="bar-label">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/* --------------------------------- Modal ----------------------------------- */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
  icon,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  icon?: IconName;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Its own effect, so the sounds play once per opening and closing,
  // not each time the parent re-renders with a new onClose.
  useEffect(() => {
    if (!open) return;
    playSound("open");
    return () => playSound("close");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusable = panel?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    window.setTimeout(() => focusable?.focus(), 30);

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'),
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("modal-open");
      previous?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal modal-${size}`} role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={panelRef}>
        <div className="modal-head">
          <div className="modal-heading">
            {icon ? <span className="modal-icon"><Icon name={icon} size={20} /></span> : null}
            <div>
              <h2 id="modal-title">{title}</h2>
              {subtitle ? <p>{subtitle}</p> : null}
            </div>
          </div>
          <IconButton icon="x" label="Close dialog" onClick={onClose} />
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------- Empty state ------------------------------- */
export function EmptyState({
  icon = "sparkles",
  title,
  body,
  action,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name={icon} size={26} /></span>
      <h3>{title}</h3>
      {body ? <p>{body}</p> : null}
      {action}
    </div>
  );
}

/* ------------------------------- Page header ------------------------------- */
export function PageHeader({
  title,
  subtitle,
  actions,
  eyebrow,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-heading">
        {eyebrow ? <span className="page-eyebrow">{eyebrow}</span> : null}
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  );
}

export function StatTile({
  icon,
  label,
  value,
  hint,
  tone = "accent",
}: {
  icon: IconName;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "accent" | "good" | "amber" | "teal" | "pink";
}) {
  return (
    <div className={`stat-tile stat-${tone}`}>
      <span className="stat-icon"><Icon name={icon} size={22} /></span>
      <div>
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {hint ? <span className="stat-hint">{hint}</span> : null}
      </div>
    </div>
  );
}

export function Callout({
  tone = "info",
  icon = "lightbulb",
  title,
  children,
}: {
  tone?: "info" | "warn" | "success" | "accent";
  icon?: IconName;
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className={`callout callout-${tone}`}>
      <span className="callout-icon"><Icon name={icon} size={18} /></span>
      <div>
        {title ? <strong>{title}</strong> : null}
        <div className="callout-body">{children}</div>
      </div>
    </div>
  );
}

/* --------------------------------- Toasts ---------------------------------- */
export function ToastHost() {
  const { toasts, dismissToast } = useStore();
  if (!toasts.length) return null;
  return createPortal(
    <div className="toast-host" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div className={`toast toast-${toast.tone}`} key={toast.id}>
          <span className="toast-dot" />
          <span>{toast.message}</span>
          <IconButton icon="x" label="Dismiss notification" size="sm" onClick={() => dismissToast(toast.id)} />
        </div>
      ))}
    </div>,
    document.body,
  );
}
