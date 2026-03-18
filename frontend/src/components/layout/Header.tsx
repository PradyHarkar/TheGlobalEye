import { Bell } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface HeaderProps {
  breadcrumb?: string;
}

export function Header({ breadcrumb }: HeaderProps) {
  const { user } = useAuth();

  return (
    <header
      className="h-14 flex items-center justify-between px-6 border-b border-[#222] bg-black shrink-0"
      style={{ zIndex: 10 }}
    >
      {/* Left: logo */}
      <div className="flex items-center gap-4 min-w-0">
        <span className="text-white font-bold tracking-[0.25em] text-sm uppercase select-none">
          GLOBAL-EYE
        </span>
        {breadcrumb && (
          <>
            <span className="text-[#333] text-sm">/</span>
            <span className="text-gray-400 text-sm tracking-wider uppercase truncate">{breadcrumb}</span>
          </>
        )}
      </div>

      {/* Right */}
      <div className="flex items-center gap-4">
        {user && (
          <>
            <span className="hidden sm:block text-xs text-gray-500 tracking-widest uppercase">
              {user.orgId}
            </span>
            <span className="hidden sm:block text-xs text-gray-300 tracking-wide">{user.name}</span>
          </>
        )}
        <button className="relative text-gray-400 hover:text-white transition-colors p-1" aria-label="Notifications">
          <Bell size={18} />
          <span className="absolute top-0 right-0 w-2 h-2 bg-[#005288] rounded-full" />
        </button>
      </div>
    </header>
  );
}
