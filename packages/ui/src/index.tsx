import type { ButtonHTMLAttributes, ElementType, ReactNode } from "react";

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** Format an integer minor-unit string with fixed decimals and thousands separators. */
export function formatMoney(minor: string | bigint, decimals: number): string {
  let value: bigint;
  try {
    value = typeof minor === "bigint" ? minor : BigInt(minor || "0");
  } catch {
    return String(minor);
  }
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const fraction = (abs % base).toString().padStart(decimals, "0");
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const body = decimals === 0 ? grouped : `${grouped}.${fraction}`;
  return negative ? `-${body}` : body;
}

export function Money({
  amount,
  decimals,
  code,
  className,
}: {
  amount: string | bigint;
  decimals: number;
  code?: string;
  className?: string;
}) {
  return (
    <span className={cx("tabular-nums break-words [overflow-wrap:anywhere]", className)}>
      {formatMoney(amount, decimals)}
      {code ? <span className="ml-1 text-[0.8em] font-medium text-muted">{code}</span> : null}
    </span>
  );
}

export function Card({
  children,
  className,
  as: Tag = "section",
  tone = "surface",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
  tone?: "surface" | "cloud";
}) {
  return <Tag className={cx("sl-card min-w-0 rounded-card", tone === "cloud" ? "sl-card-cloud border border-line bg-surface" : "border border-line bg-surface", className)}>{children}</Tag>;
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
}) {
  const base =
    "sl-control inline-flex items-center justify-center gap-2 rounded-[14px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
  const sizes = { sm: "min-h-[44px] px-3 text-[13px]", md: "min-h-[44px] px-4 text-sm" };
  const variants = {
    primary: "sl-primary bg-charcoal text-white hover:bg-charcoal/90",
    secondary: "border border-line bg-surface text-ink hover:border-accent/40 hover:bg-cloud",
    ghost: "text-ink hover:bg-cloud",
    danger: "border border-danger/30 bg-surface text-danger hover:bg-danger/5",
  };
  return <button type={type} className={cx(base, sizes[size], variants[variant], className)} {...props} />;
}

export function LinkButton({
  as: Component = "a",
  href,
  variant = "primary",
  size = "md",
  className,
  children,
}: {
  as?: ElementType;
  href: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  className?: string;
  children: ReactNode;
}) {
  const base =
    "sl-control inline-flex items-center justify-center gap-2 rounded-[14px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2";
  const sizes = { sm: "min-h-[44px] px-3 text-[13px]", md: "min-h-[44px] px-4 text-sm" };
  const variants = {
    primary: "sl-primary bg-charcoal text-white hover:bg-charcoal/90",
    secondary: "border border-line bg-surface text-ink hover:border-accent/40 hover:bg-cloud",
    ghost: "text-ink hover:bg-cloud",
    danger: "border border-danger/30 bg-surface text-danger hover:bg-danger/5",
  };
  return (
    <Component href={href} className={cx(base, sizes[size], variants[variant], className)}>
      {children}
    </Component>
  );
}

const TONES: Record<string, string> = {
  neutral: "bg-cloud text-muted border-line",
  success: "bg-ok/10 text-ok border-ok/20",
  warning: "bg-warn/10 text-warn border-warn/20",
  danger: "bg-danger/10 text-danger border-danger/20",
  accent: "bg-accent/10 text-accent border-accent/20",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[.045em]",
        TONES[tone],
        className,
      )}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-75"/>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: keyof typeof TONES }> = {
    draft: { label: "Draft", tone: "neutral" },
    open: { label: "Open", tone: "accent" },
    partially_paid: { label: "Partially paid", tone: "warning" },
    paid: { label: "Paid", tone: "success" },
    expired: { label: "Expired", tone: "neutral" },
    cancelled: { label: "Cancelled", tone: "danger" },
    pending_approval: { label: "Pending approval", tone: "warning" },
    approved: { label: "Approved", tone: "accent" },
    submitted: { label: "Submitted", tone: "warning" },
    confirmed: { label: "Confirmed", tone: "success" },
    rejected: { label: "Rejected", tone: "danger" },
    failed: { label: "Failed", tone: "danger" },
    resolved: { label: "Resolved", tone: "success" },
    dismissed: { label: "Dismissed", tone: "neutral" },
    allocated: { label: "Allocated", tone: "success" },
    exception: { label: "Exception", tone: "warning" },
    closed: { label: "Closed", tone: "neutral" },
  };
  const entry = map[status] ?? { label: status.replace(/_/g, " "), tone: "neutral" as const };
  return <Badge tone={entry.tone}>{entry.label}</Badge>;
}

export function PageHeader({
  title,
  subtitle,
  actions,
  eyebrow,
  featured = false,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  eyebrow?: string;
  featured?: boolean;
}) {
  return (
    <div className={cx("mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", featured ? "sl-featured rounded-card border border-line bg-surface p-5 shadow-[var(--shadow-card)] sm:p-8" : "border-b border-line/85 pb-5")}>
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-accent">{eyebrow}</p>}
        <h1 className="break-words text-[32px] font-semibold leading-[40px] tracking-[-0.04em] text-ink">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="sl-card sl-paper flex flex-col items-center justify-center rounded-card border border-line bg-surface px-6 py-12 text-center">
      <span aria-hidden="true" className="mb-4 grid h-14 w-14 place-items-center rounded-[18px] border border-white bg-cloud text-accent shadow-[var(--shadow-card)]"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 7h14l2 11H3L5 7Z"/><path d="M9 7V5a3 3 0 016 0v2M8 14h8"/></svg></span>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export const inputClass =
  "sl-control min-h-[44px] w-full rounded-ctl border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted placeholder:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export const labelClass = "mb-1 block text-[13px] font-medium text-ink";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className={labelClass} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && !error ? <p className="mt-1 text-[13px] text-muted">{hint}</p> : null}
      {error ? (
        <p role="alert" className="mt-1 text-[13px] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Notice({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "success" | "warning" | "danger" | "accent";
  children: ReactNode;
}) {
  const tones = {
    neutral: "border-line bg-canvas text-ink",
    success: "border-ok/25 bg-ok/5 text-ok",
    warning: "border-warn/25 bg-warn/5 text-warn",
    danger: "border-danger/25 bg-danger/5 text-danger",
    accent: "border-accent/25 bg-accent/5 text-accent",
  };
  return <div role={tone === "danger" ? "alert" : tone === "success" ? "status" : undefined} className={cx("sl-feedback rounded-ctl border px-4 py-3 text-sm", tones[tone])}>{children}</div>;
}

export function Stat({
  label,
  value,
  hint,
  emphasis = false,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  emphasis?: boolean;
}) {
  return (
    <Card tone="cloud" className={cx("p-4 sm:p-5", emphasis && "sl-metric-emphasis !border-accent/30 !bg-[#edf4f6]")}>
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className="mt-1 break-words text-xl font-semibold tabular-nums text-ink [overflow-wrap:anywhere] sm:text-2xl">{value}</p>
      {hint ? <p className="mt-1 text-[13px] text-muted [overflow-wrap:anywhere]">{hint}</p> : null}
    </Card>
  );
}

export function shortHash(hash: string, head = 8, tail = 6): string {
  if (hash.length <= head + tail + 1) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}
