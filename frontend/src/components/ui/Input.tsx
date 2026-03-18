import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, id, className = '', ...props }: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold tracking-widest uppercase text-gray-400"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={[
          'bg-[#111] text-white border px-4 py-3 text-sm outline-none transition-all duration-150 w-full',
          error
            ? 'border-red-500 focus:border-red-400'
            : 'border-[#222] focus:border-[#005288]',
          className,
        ].join(' ')}
        {...props}
      />
      {hint && !error && <p className="text-xs text-gray-500">{hint}</p>}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
