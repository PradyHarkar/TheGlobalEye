import { useState } from 'react';
import { CheckSquare, Clock, AlertCircle, Calendar, User } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

type Priority = 'HIGH' | 'MEDIUM' | 'LOW';
type ActionStatus = 'Assigned' | 'In Progress' | 'Done';

interface ActionItem {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: ActionStatus;
  assignedDate: string;
  dueDate: string;
  issueRef: string;
  region: string;
}

const actions: ActionItem[] = [
  {
    id: 'ACT-019',
    title: 'Inspect flood barriers in River Basin South',
    description: 'Ground truth verification of flood extent detected by Sentinel-2 analysis. Document barrier integrity and submit photographic evidence.',
    priority: 'HIGH',
    status: 'In Progress',
    assignedDate: '2026-03-17',
    dueDate: '2026-03-19',
    issueRef: 'ISS-044',
    region: 'River Basin South',
  },
  {
    id: 'ACT-018',
    title: 'Document storm damage — Northern Corridor km 34–67',
    description: 'Field survey of road and infrastructure damage following Storm Bravo. Coordinate with repair crews and update damage registry.',
    priority: 'HIGH',
    status: 'Assigned',
    assignedDate: '2026-03-17',
    dueDate: '2026-03-18',
    issueRef: 'ISS-046',
    region: 'Northern Corridor',
  },
  {
    id: 'ACT-017',
    title: 'Monitor vegetation recovery in Zone Delta-3',
    description: 'Weekly ground observation of burn area. Compare with NDVI satellite readings. Report anomalies within 4 hours of detection.',
    priority: 'MEDIUM',
    status: 'In Progress',
    assignedDate: '2026-03-14',
    dueDate: '2026-03-21',
    issueRef: 'ISS-045',
    region: 'Zone Delta-3',
  },
  {
    id: 'ACT-016',
    title: 'Submit environmental report for Eco Reserve 12',
    description: 'Compile monthly compliance report including boundary violations detected in satellite imagery. Coordinate with legal team.',
    priority: 'MEDIUM',
    status: 'Assigned',
    assignedDate: '2026-03-16',
    dueDate: '2026-03-22',
    issueRef: 'ISS-043',
    region: 'Eco Reserve 12',
  },
  {
    id: 'ACT-015',
    title: 'Update asset registry for Port Alpha facilities',
    description: 'Cross-reference new imagery data with existing asset records. Flag any unregistered structures.',
    priority: 'LOW',
    status: 'Done',
    assignedDate: '2026-03-12',
    dueDate: '2026-03-15',
    issueRef: 'ISS-039',
    region: 'Port Alpha',
  },
];

const priorityStyles: Record<Priority, string> = {
  HIGH: 'bg-red-900 text-red-300 border border-red-700',
  MEDIUM: 'bg-amber-900 text-amber-300 border border-amber-700',
  LOW: 'bg-[#1a1a1a] text-gray-400 border border-[#333]',
};

const statusStyles: Record<ActionStatus, string> = {
  'Assigned': 'bg-[#005288]/20 text-[#4d9fcd] border border-[#005288]/40',
  'In Progress': 'bg-amber-900/30 text-amber-300 border border-amber-700/40',
  'Done': 'bg-emerald-900/30 text-emerald-400 border border-emerald-700/40',
};

export default function ActionerDashboard() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<ActionStatus | 'All'>('All');

  const pending = actions.filter((a) => a.status === 'Assigned').length;
  const inProgress = actions.filter((a) => a.status === 'In Progress').length;
  const done = actions.filter((a) => a.status === 'Done').length;

  const filtered = filter === 'All' ? actions : actions.filter((a) => a.status === filter);

  const stats = [
    { label: 'Pending', value: pending, color: 'text-[#4d9fcd]', icon: <AlertCircle size={18} /> },
    { label: 'In Progress', value: inProgress, color: 'text-amber-400', icon: <Clock size={18} /> },
    { label: 'Completed', value: done, color: 'text-emerald-400', icon: <CheckSquare size={18} /> },
  ];

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      {/* Welcome */}
      <div>
        <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">
          My Actions — {user?.name}
        </h2>
        <p className="text-gray-500 text-sm mt-1">Field operations &amp; task management</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className={s.color}>{s.icon}</span>
            </div>
            <div className="text-3xl font-bold text-white">{s.value}</div>
            <div className="text-xs font-semibold tracking-widest uppercase text-gray-400 mt-1">{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {(['All', 'Assigned', 'In Progress', 'Done'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={[
              'px-4 py-1.5 text-xs font-bold tracking-widest uppercase border transition-all',
              filter === f
                ? 'bg-white text-black border-white'
                : 'bg-transparent text-gray-400 border-[#333] hover:border-gray-400 hover:text-white',
            ].join(' ')}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Actions list */}
      <div className="flex flex-col gap-4">
        {filtered.map((item) => (
          <Card key={item.id} className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="flex-1 min-w-0">
                {/* Badges */}
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-xs text-gray-600 font-mono">{item.id}</span>
                  <span className={`text-xs font-bold tracking-widest uppercase px-2 py-0.5 ${priorityStyles[item.priority]}`}>
                    {item.priority}
                  </span>
                  <span className={`text-xs font-semibold tracking-wide uppercase px-2 py-0.5 ${statusStyles[item.status]}`}>
                    {item.status}
                  </span>
                </div>

                <h3 className="text-white text-sm font-semibold mb-1">{item.title}</h3>
                <p className="text-gray-500 text-xs leading-relaxed mb-3">{item.description}</p>

                {/* Meta */}
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-600">
                  <span className="flex items-center gap-1">
                    <User size={11} />
                    Region: {item.region}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar size={11} />
                    Assigned: {item.assignedDate}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={11} />
                    Due: {item.dueDate}
                  </span>
                  <span className="text-[#4d9fcd]">Ref: {item.issueRef}</span>
                </div>
              </div>

              <div className="flex sm:flex-col gap-2 shrink-0">
                {item.status !== 'Done' && (
                  <Button size="sm" variant="secondary">
                    {item.status === 'Assigned' ? 'Start' : 'Complete'}
                  </Button>
                )}
                <Button size="sm" variant="secondary">
                  Details
                </Button>
              </div>
            </div>
          </Card>
        ))}

        {filtered.length === 0 && (
          <div className="flex flex-col items-center py-12 text-gray-600">
            <CheckSquare size={32} className="mb-3 text-[#222]" />
            <p className="text-sm tracking-wide">No actions in this category</p>
          </div>
        )}
      </div>
    </div>
  );
}
