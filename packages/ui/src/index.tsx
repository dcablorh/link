import type { ButtonHTMLAttributes, ReactNode } from "react";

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
  return <Tag className={cx("min-w-0 rounded-card", tone === "cloud" ? "bg-cloud" : "border border-line bg-surface", className)}>{children}</Tag>;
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
    "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
  const sizes = { sm: "min-h-[44px] px-3 text-[13px]", md: "min-h-[44px] px-4 text-sm" };
  const variants = {
    primary: "bg-charcoal text-cloud hover:bg-charcoal/90",
    secondary: "border border-line bg-surface text-ink hover:bg-cloud",
    ghost: "text-ink hover:bg-cloud",
    danger: "border border-danger/30 bg-surface text-danger hover:bg-danger/5",
  };
  return <button type={type} className={cx(base, sizes[size], variants[variant], className)} {...props} />;
}

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
}: {
  href: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  className?: string;
  children: ReactNode;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2";
  const sizes = { sm: "min-h-[44px] px-3 text-[13px]", md: "min-h-[44px] px-4 text-sm" };
  const variants = {
    primary: "bg-charcoal text-cloud hover:bg-charcoal/90",
    secondary: "border border-line bg-surface text-ink hover:bg-cloud",
    ghost: "text-ink hover:bg-cloud",
    danger: "border border-danger/30 bg-surface text-danger hover:bg-danger/5",
  };
  return (
    <a href={href} className={cx(base, sizes[size], variants[variant], className)}>
      {children}
    </a>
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
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide",
        TONES[tone],
        className,
      )}
    >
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
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="break-words text-[32px] font-semibold leading-[40px] tracking-[-0.03em] text-ink">{title}</h1>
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
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-cloud/60 px-6 py-12 text-center">
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export const inputClass =
  "min-h-[44px] w-full rounded-ctl border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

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
  return <div role={tone === "danger" ? "alert" : undefined} className={cx("rounded-ctl border px-3 py-2 text-sm", tones[tone])}>{children}</div>;
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <Card tone="cloud" className="p-4 sm:p-5">
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className="mt-1 break-words text-xl font-semibold tabular-nums text-ink [overflow-wrap:anywhere] sm:text-2xl">{value}</p>
      {hint ? <p className="mt-1 text-[13px] text-muted">{hint}</p> : null}
    </Card>
  );
}

export function shortHash(hash: string, head = 8, tail = 6): string {
  if (hash.length <= head + tail + 1) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}
