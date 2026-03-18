import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  header?: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function Card({ children, header, className = '', onClick }: CardProps) {
  return (
    <div
      className={['bg-[#111] border border-[#222] flex flex-col', onClick ? 'cursor-pointer hover:border-[#005288] transition-colors' : '', className].join(' ')}
      onClick={onClick}
    >
      {header && (
        <div className="border-b border-[#222] px-5 py-3">
          {header}
        </div>
      )}
      <div className="flex-1">
        {children}
      </div>
    </div>
  );
}
