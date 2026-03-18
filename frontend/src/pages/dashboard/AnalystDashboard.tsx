import { useNavigate } from 'react-router-dom';
import { Database, Lightbulb, ClipboardList, Upload, Plus, Settings, Eye, Clock } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

const stats = [
  { label: 'Data Sources', value: '3', sub: 'Configured', icon: <Database size={20} />, color: 'text-[#4d9fcd]' },
  { label: 'Active Insights', value: '12', sub: 'Running queries', icon: <Lightbulb size={20} />, color: 'text-emerald-400' },
  { label: 'Pending Reviews', value: '5', sub: 'Require attention', icon: <ClipboardList size={20} />, color: 'text-amber-400' },
  { label: 'Latest Upload', value: 'OK', sub: '2 hours ago', icon: <Upload size={20} />, color: 'text-purple-400' },
];

const recentActivity = [
  { time: '09:42', action: 'Sentinel-2 imagery ingested', region: 'Northern Corridor', status: 'success' },
  { time: '08:15', action: 'NDVI analysis completed', region: 'Zone Alpha-7', status: 'success' },
  { time: '07:30', action: 'Change detection flagged', region: 'Urban Perimeter', status: 'warning' },
  { time: 'Yesterday', action: 'Planet Labs feed reconnected', region: 'Global', status: 'success' },
  { time: 'Yesterday', action: 'Insight rule updated', region: 'Water Bodies Config', status: 'info' },
];

const statusColors: Record<string, string> = {
  success: 'text-emerald-400',
  warning: 'text-amber-400',
  info: 'text-[#4d9fcd]',
  error: 'text-red-400',
};

const statusDots: Record<string, string> = {
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  info: 'bg-[#4d9fcd]',
  error: 'bg-red-400',
};

export default function AnalystDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      {/* Welcome */}
      <div>
        <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">
          Welcome back, {user?.name?.split(' ')[0] ?? 'Analyst'}
        </h2>
        <p className="text-gray-500 text-sm mt-1">Analyst workspace — {user?.orgId}</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-start justify-between mb-3">
              <span className={s.color}>{s.icon}</span>
            </div>
            <div className="text-2xl font-bold text-white mb-0.5">{s.value}</div>
            <div className="text-xs font-semibold tracking-widest uppercase text-gray-400">{s.label}</div>
            <div className="text-xs text-gray-600 mt-0.5">{s.sub}</div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick actions */}
        <Card
          header={
            <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Quick Actions</span>
          }
          className="lg:col-span-1"
        >
          <div className="p-4 flex flex-col gap-2">
            <button
              onClick={() => navigate('/data-sources')}
              className="flex items-center gap-3 p-3 hover:bg-[#1a1a1a] transition-colors text-left group"
            >
              <div className="w-8 h-8 bg-[#005288]/20 flex items-center justify-center text-[#4d9fcd] group-hover:bg-[#005288]/40 transition-colors">
                <Settings size={14} />
              </div>
              <div>
                <div className="text-white text-xs font-semibold tracking-wide">Configure Data Source</div>
                <div className="text-gray-600 text-xs">Connect Sentinel, Planet, Custom</div>
              </div>
            </button>
            <button
              onClick={() => navigate('/upload')}
              className="flex items-center gap-3 p-3 hover:bg-[#1a1a1a] transition-colors text-left group"
            >
              <div className="w-8 h-8 bg-emerald-900/30 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-900/50 transition-colors">
                <Upload size={14} />
              </div>
              <div>
                <div className="text-white text-xs font-semibold tracking-wide">Upload Business Data</div>
                <div className="text-gray-600 text-xs">CSV, GeoJSON, imagery files</div>
              </div>
            </button>
            <button
              onClick={() => navigate('/compare')}
              className="flex items-center gap-3 p-3 hover:bg-[#1a1a1a] transition-colors text-left group"
            >
              <div className="w-8 h-8 bg-amber-900/30 flex items-center justify-center text-amber-400 group-hover:bg-amber-900/50 transition-colors">
                <Eye size={14} />
              </div>
              <div>
                <div className="text-white text-xs font-semibold tracking-wide">Review Insights</div>
                <div className="text-gray-600 text-xs">Compare imagery &amp; analysis</div>
              </div>
            </button>
            <div className="pt-2 border-t border-[#1a1a1a]">
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => navigate('/insights-config')}
              >
                <Plus size={12} className="inline mr-1" />
                New Insight Rule
              </Button>
            </div>
          </div>
        </Card>

        {/* Recent activity */}
        <Card
          header={
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Recent Activity</span>
              <Clock size={14} className="text-gray-600" />
            </div>
          }
          className="lg:col-span-2"
        >
          <div className="divide-y divide-[#1a1a1a]">
            {recentActivity.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 px-5 py-3">
                <div className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${statusDots[item.status]}`} />
                <div className="flex-1 min-w-0">
                  <div className={`text-xs font-medium ${statusColors[item.status]}`}>{item.action}</div>
                  <div className="text-gray-600 text-xs mt-0.5">{item.region}</div>
                </div>
                <div className="text-gray-600 text-xs shrink-0">{item.time}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
