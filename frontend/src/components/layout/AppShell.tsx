import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

interface AppShellProps {
  children: ReactNode;
  breadcrumb?: string;
}

export function AppShell({ children, breadcrumb }: AppShellProps) {
  return (
    <div className="flex h-screen bg-black overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <Header breadcrumb={breadcrumb} />
        <main className="flex-1 overflow-y-auto bg-[#0a0a0a] p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
