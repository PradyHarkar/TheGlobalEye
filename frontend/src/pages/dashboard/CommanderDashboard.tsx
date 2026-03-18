import { AlertTriangle, Shield, Globe, Activity, TrendingUp, ChevronRight } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

const stats = [
  { label: 'Active Issues', value: '7', delta: '+2', color: 'text-red-400', icon: <AlertTriangle size={18} /> },
  { label: 'Resolved (24h)', value: '14', delta: '+14', color: 'text-emerald-400', icon: <Shield size={18} /> },
  { label: 'Regions Monitored', value: '23', delta: '0', color: 'text-[#4d9fcd]', icon: <Globe size={18} /> },
  { label: 'Data Feeds Active', value: '5/6', delta: '-1', color: 'text-amber-400', icon: <Activity size={18} /> },
];

type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

const issues: {
  id: string;
  title: string;
  region: string;
  severity: Severity;
  detected: string;
  status: string;
  assignedTo: string;
}[] = [
  { id: 'ISS-047', title: 'Unauthorized vessel in restricted zone', region: 'Maritime Sector B', severity: 'CRITICAL', detected: '12 min ago', status: 'Open', assignedTo: 'Field Team Alpha' },
  { id: 'ISS-046', title: 'Infrastructure damage detected post-storm', region: 'Northern Corridor', severity: 'HIGH', detected: '1h ago', status: 'In Progress', assignedTo: 'Actioner J. Reyes' },
  { id: 'ISS-045', title: 'Vegetation burn anomaly — possible wildfire risk', region: 'Zone Delta-3', severity: 'HIGH', detected: '3h ago', status: 'Under Review', assignedTo: 'Analyst K. Patel' },
  { id: 'ISS-044', title: 'Flood extent expansion detected', region: 'River Basin South', severity: 'MEDIUM', detected: '6h ago', status: 'Open', assignedTo: 'Unassigned' },
  { id: 'ISS-043', title: 'Construction in protected buffer zone', region: 'Eco Reserve 12', severity: 'MEDIUM', detected: '1 day ago', status: 'Escalated', assignedTo: 'Commander Review' },
];

const suggestedActions = [
  { action: 'Deploy maritime patrol unit to Sector B', priority: 'CRITICAL', issueId: 'ISS-047' },
  { action: 'Request aerial assessment of Northern Corridor', priority: 'HIGH', issueId: 'ISS-046' },
  { action: 'Notify environmental agency — Eco Reserve 12', priority: 'MEDIUM', issueId: 'ISS-043' },
];

const severityStyles: Record<Severity, string> = {
  CRITICAL: 'bg-red-900 text-red-300 border border-red-700',
  HIGH: 'bg-orange-900 text-orange-300 border border-orange-700',
  MEDIUM: 'bg-amber-900 text-amber-300 border border-amber-700',
  LOW: 'bg-[#111] text-gray-400 border border-[#333]',
};

const actionPriorityStyle: Record<string, string> = {
  CRITICAL: 'text-red-400',
  HIGH: 'text-orange-400',
  MEDIUM: 'text-amber-400',
};

export default function CommanderDashboard() {
  const { user } = useAuth();

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      {/* Welcome */}
      <div>
        <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">
          Operations Center — {user?.orgId}
        </h2>
        <p className="text-gray-500 text-sm mt-1">Commander view — live situation awareness</p>
      </div>

      {/* Critical alert banner */}
      <div className="bg-red-950 border border-red-800 px-5 py-3 flex items-center gap-3">
        <AlertTriangle size={18} className="text-red-400 shrink-0" />
        <div className="flex-1 min-w-0">
          <span className="text-red-300 text-sm font-semibold">CRITICAL ALERT: </span>
          <span className="text-red-300 text-sm">Unauthorized vessel detected in Maritime Sector B — immediate action required.</span>
        </div>
        <Button size="sm" variant="danger" className="shrink-0">
          View ISS-047
        </Button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className={s.color}>{s.icon}</span>
              <span className={`text-xs font-bold ${s.delta.startsWith('+') ? 'text-emerald-400' : s.delta.startsWith('-') ? 'text-red-400' : 'text-gray-600'}`}>
                {s.delta !== '0' ? s.delta : '—'}
              </span>
            </div>
            <div className="text-2xl font-bold text-white mb-0.5">{s.value}</div>
            <div className="text-xs font-semibold tracking-widest uppercase text-gray-400">{s.label}</div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map placeholder */}
        <Card
          header={
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Geographic Overview</span>
              <span className="text-xs text-[#4d9fcd] tracking-wide">Live</span>
            </div>
          }
          className="lg:col-span-2"
        >
          <div className="h-64 relative bg-[#060c14] flex items-center justify-center overflow-hidden">
            {/* Grid overlay */}
            <div
              className="absolute inset-0 opacity-10"
              style={{
                backgroundImage: 'linear-gradient(#4d9fcd 1px, transparent 1px), linear-gradient(90deg, #4d9fcd 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }}
            />
            {/* Blip dots */}
            {[
              { top: '30%', left: '25%', color: 'bg-red-500' },
              { top: '50%', left: '60%', color: 'bg-amber-500' },
              { top: '65%', left: '40%', color: 'bg-amber-500' },
              { top: '20%', left: '70%', color: 'bg-[#4d9fcd]' },
            ].map((dot, i) => (
              <div
                key={i}
                className={`absolute w-2 h-2 ${dot.color} rounded-full`}
                style={{ top: dot.top, left: dot.left }}
              >
                <div className={`absolute inset-0 ${dot.color} rounded-full animate-ping opacity-75`} />
              </div>
            ))}
            <div className="relative text-center">
              <Globe size={32} className="text-[#005288] mx-auto mb-2" />
              <div className="text-[#4d9fcd] text-xs font-bold tracking-[0.3em] uppercase">Map View</div>
              <div className="text-gray-600 text-xs tracking-widest uppercase mt-1">Full integration coming soon</div>
            </div>
          </div>
        </Card>

        {/* Suggested actions */}
        <Card
          header={
            <div className="flex items-center gap-2">
              <TrendingUp size={14} className="text-[#4d9fcd]" />
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Suggested Actions</span>
            </div>
          }
        >
          <div className="p-4 flex flex-col gap-3">
            {suggestedActions.map((item, idx) => (
              <div key={idx} className="border border-[#1a1a1a] p-3 hover:border-[#333] transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-bold tracking-widest ${actionPriorityStyle[item.priority] ?? 'text-gray-400'}`}>
                    {item.priority}
                  </span>
                  <span className="text-gray-600 text-xs">{item.issueId}</span>
                </div>
                <p className="text-gray-300 text-xs leading-relaxed">{item.action}</p>
                <button className="mt-2 flex items-center gap-1 text-[#4d9fcd] text-xs hover:text-white transition-colors">
                  Assign action <ChevronRight size={12} />
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Issues table */}
      <Card
        header={
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Active Issues</span>
            <span className="text-xs text-gray-600">{issues.length} issues</span>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                {['ID', 'Title', 'Region', 'Severity', 'Detected', 'Status', 'Assigned To'].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold tracking-widest uppercase text-gray-600 px-5 py-3 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {issues.map((issue) => (
                <tr key={issue.id} className="border-b border-[#111] hover:bg-[#0d0d0d] transition-colors">
                  <td className="px-5 py-3 text-[#4d9fcd] text-xs font-mono whitespace-nowrap">{issue.id}</td>
                  <td className="px-5 py-3 text-gray-200 text-xs max-w-xs truncate">{issue.title}</td>
                  <td className="px-5 py-3 text-gray-500 text-xs whitespace-nowrap">{issue.region}</td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    <span className={`text-xs font-bold tracking-widest uppercase px-2 py-0.5 ${severityStyles[issue.severity]}`}>
                      {issue.severity}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-600 text-xs whitespace-nowrap">{issue.detected}</td>
                  <td className="px-5 py-3 text-gray-400 text-xs whitespace-nowrap">{issue.status}</td>
                  <td className="px-5 py-3 text-gray-500 text-xs whitespace-nowrap">{issue.assignedTo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
