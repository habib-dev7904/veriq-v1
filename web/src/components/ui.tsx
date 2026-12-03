import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { ApiError } from '../lib/api';
import type { RunStatus } from '../types';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const variants: Record<Variant, string> = {
  primary: 'bg-fg text-bg hover:bg-white',
  secondary: 'border border-line bg-raised text-fg hover:border-dim',
  ghost: 'text-muted hover:bg-raised hover:text-fg',
  danger: 'border border-line text-fail hover:border-fail/50 hover:bg-fail/10',
};
const base = 'inline-flex h-8 items-center justify-center gap-2 rounded-md px-3 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50';

export function Spinner() {
  return <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />;
}

export function Button({ variant = 'secondary', loading, className, children, disabled, ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button className={cx(base, variants[variant], className)} disabled={disabled || loading} {...p}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function LinkButton({ variant = 'secondary', className, ...p }: LinkProps & { variant?: Variant }) {
  return <Link className={cx(base, variants[variant], className)} {...p} />;
}

export const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cx('rounded-lg border border-line bg-panel', className)}>{children}</div>
);

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-xl text-muted">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Section({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

const statusStyle: Record<RunStatus | 'NONE', { dot: string; text: string; label: string }> = {
  PASSED: { dot: 'bg-pass', text: 'text-pass', label: 'Passed' },
  FAILED: { dot: 'bg-fail', text: 'text-fail', label: 'Failed' },
  ERROR: { dot: 'bg-warn', text: 'text-warn', label: 'Error' },
  RUNNING: { dot: 'bg-muted animate-pulse', text: 'text-muted', label: 'Running' },
  NONE: { dot: 'bg-dim', text: 'text-muted', label: 'Not run' },
};
export function StatusBadge({ status }: { status?: RunStatus | null }) {
  const s = statusStyle[status ?? 'NONE'];
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-[13px] font-medium', s.text)}>
      <span className={cx('h-1.5 w-1.5 rounded-full', s.dot)} />
      {s.label}
    </span>
  );
}

export const inputClass =
  'w-full rounded-md border border-line bg-bg px-3 py-1.5 text-[13px] text-fg placeholder:text-dim focus:border-muted focus:outline-none';

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-line px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ error }: { error: Error | null | undefined }) {
  if (!error) return null;
  const issues = error instanceof ApiError ? error.issues : undefined;
  return (
    <div role="alert" className="mb-4 rounded-md border border-fail/30 bg-fail/10 px-3 py-2 text-[13px] text-fail">
      <p>{error.message}</p>
      {issues && issues.length > 0 && (
        <ul className="mt-1 list-inside list-disc text-fail/90">
          {issues.map((i, n) => <li key={n}>{i.path.length ? `${i.path.join('.')}: ` : ''}{i.message}</li>)}
        </ul>
      )}
    </div>
  );
}

export const Loading = () => (
  <div className="space-y-3" aria-busy>
    {[60, 100, 80].map((w) => <div key={w} className="h-4 animate-pulse rounded bg-raised" style={{ width: `${w}%` }} />)}
  </div>
);

export function CodeBlock({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <pre className={cx('max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-md border border-line bg-bg p-3 font-mono text-xs leading-relaxed text-fg/90', className)}>
      {children}
    </pre>
  );
}
