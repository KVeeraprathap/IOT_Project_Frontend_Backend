import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';

interface AuthInputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  icon: ReactNode;
  label: string;
  rightElement?: ReactNode;
}

export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(function AuthInput(
  { error, icon, id, label, rightElement, className = '', ...props },
  ref
) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-bold text-slate-700">
        {label}
      </label>
      <div
        className={`flex min-h-14 items-center gap-3 rounded-lg border bg-slate-50 px-4 transition focus-within:border-blue-400 focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(59,130,246,0.12)] ${
          error ? 'border-red-300' : 'border-slate-200'
        } ${className}`}
      >
        <input
          id={id}
          ref={ref}
          className="min-w-0 flex-1 bg-transparent text-base font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
        />
        {rightElement ?? <span className="text-slate-400">{icon}</span>}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
});

