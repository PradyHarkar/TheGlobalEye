import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  Layers,
  Database,
  Settings,
  Upload,
  AlertTriangle,
  BarChart2,
  CheckSquare,
  Clock,
  ChevronRight,
  Eye,
  LogOut,
  ScanEye,
  FlaskConical,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import type { UserRole } from '../../types';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  roles: UserRole[] | 'all';
}

const navItems: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/dashboard',
    icon: <Home size={18} />,
    roles: 'all',
  },
  {
    label: 'Compare Images',
    to: '/compare',
    icon: <Layers size={18} />,
    roles: 'all',
  },
  {
    label: 'Analyze Footage',
    to: '/analyze-footage',
    icon: <ScanEye size={18} />,
    roles: ['analyst', 'commander'],
  },
  {
    label: 'Test Model',
    to: '/test-model',
    icon: <FlaskConical size={18} />,
    roles: ['analyst'],
  },
  // Analyst
  {
    label: 'Data Sources',
    to: '/data-sources',
    icon: <Database size={18} />,
    roles: ['analyst'],
  },
  {
    label: 'Insights Config',
    to: '/insights-config',
    icon: <Settings size={18} />,
    roles: ['analyst'],
  },
  {
    label: 'Upload Data',
    to: '/upload',
    icon: <Upload size={18} />,
    roles: ['analyst'],
  },
  // Commander
  {
    label: 'Live Issues',
    to: '/issues',
    icon: <AlertTriangle size={18} />,
    roles: ['commander'],
  },
  {
    label: 'Reports',
    to: '/reports',
    icon: <BarChart2 size={18} />,
    roles: ['commander'],
  },
  // Actioner
  {
    label: 'My Actions',
    to: '/actions',
    icon: <CheckSquare size={18} />,
    roles: ['actioner'],
  },
  {
    label: 'History',
    to: '/history',
    icon: <Clock size={18} />,
    roles: ['actioner'],
  },
];

const roleBadgeColor: Record<UserRole, string> = {
  analyst: 'bg-[#005288] text-white',
  commander: 'bg-amber-700 text-white',
  actioner: 'bg-emerald-700 text-white',
};

export function Sidebar() {
  const { user, signOut } = useAuth();
  const [expanded, setExpanded] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  const role = user?.role ?? 'analyst';

  const filteredItems = navItems.filter(
    (item) => item.roles === 'all' || item.roles.includes(role)
  );

  const dashboardTo = `/dashboard/${role}`;

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <aside
      className="flex flex-col bg-black border-r border-[#222] shrink-0 transition-all duration-200"
      style={{ width: expanded ? 240 : 64 }}
    >
      {/* Toggle */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-[#222]">
        {expanded && (
          <div className="flex items-center gap-2">
            <Eye size={16} className="text-[#4d9fcd]" />
            <span className="text-xs font-bold tracking-[0.2em] text-white uppercase">Global-Eye</span>
          </div>
        )}
        <button
          onClick={() => setExpanded((e) => !e)}
          className="text-gray-500 hover:text-white transition-colors ml-auto p-1"
          aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          <ChevronRight
            size={16}
            className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 overflow-y-auto">
        {filteredItems.map((item) => {
          const to = item.to === '/dashboard' ? dashboardTo : item.to;
          return (
            <NavLink
              key={item.label}
              to={to}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 px-4 py-3 text-sm transition-all duration-100 relative',
                  isActive
                    ? 'text-white bg-[#0a0a0a] before:absolute before:left-0 before:top-0 before:bottom-0 before:w-0.5 before:bg-[#005288]'
                    : 'text-gray-500 hover:text-gray-200 hover:bg-[#0a0a0a]',
                ].join(' ')
              }
            >
              <span className="shrink-0">{item.icon}</span>
              {expanded && (
                <span className="tracking-wide uppercase text-xs font-medium truncate">
                  {item.label}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User */}
      <div className="border-t border-[#222] p-3">
        {expanded ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#005288] flex items-center justify-center text-white text-xs font-bold uppercase shrink-0">
                {user?.name?.charAt(0) ?? 'U'}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-white text-xs font-medium truncate">{user?.name}</span>
                <span className={`text-xs px-1.5 py-0.5 font-bold tracking-wider uppercase self-start mt-0.5 ${roleBadgeColor[role]}`}>
                  {role}
                </span>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex items-center gap-2 text-gray-500 hover:text-red-400 transition-colors text-xs uppercase tracking-widest px-1 py-1 disabled:opacity-40"
            >
              <LogOut size={14} />
              {signingOut ? 'Signing out...' : 'Sign Out'}
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 bg-[#005288] flex items-center justify-center text-white text-xs font-bold uppercase">
              {user?.name?.charAt(0) ?? 'U'}
            </div>
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="text-gray-500 hover:text-red-400 transition-colors p-1 disabled:opacity-40"
              aria-label="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
