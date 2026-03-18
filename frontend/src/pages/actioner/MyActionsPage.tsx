import { useState } from 'react';
import { CheckSquare, Clock, AlertCircle, Calendar, User, Flag } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

type Priority = 'HIGH' | 'MEDIUM' | 'LOW';
type ActionStatus = 'Assigned' | 'In Progress' | 'Done' | 'Overdue';

interface ActionItem {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: ActionStatus;
  assignedBy: string;
  dueDate: string;
  issueRef: string;
  region: string;
}

const actions: ActionItem[] = [
  {
    id: 'ACT-023',
    title: 'Deploy sensor array — Zone Echo-5',
    description: 'Install and calibrate 4 IoT ground sensors in Zone Echo-5 as per deployment plan. Verify connectivity and log first readings.',
    priority: 'HIGH',
    status: 'Assigned',
    assignedBy: 'Cmdr. Reyes',
    dueDate: '2026-03-19',
    issueRef: 'ISS-051',
    region: 'Zone Echo-5',
  },
  {
    id: 'ACT-022',
    title: 'Extinguish controlled burn — Delta-3 North',
    description: 'Coordinate with fire management team to contain the flagged ignition point. Document outcome and update incident log.',
    priority: 'HIGH',
    status: 'In Progress',
    assignedBy: 'Cmdr. Walsh',
    dueDate: '2026-03-18',
    issueRef: 'ISS-050',
    region: 'Zone Delta-3',
  },
  {
    id: 'ACT-021',
    title: 'Verify flood barrier integrity — River South',
    description: 'Physical inspection of compromised flood barrier sections. Photograph, measure and file urgent repair request.',
    priority: 'HIGH',
    status: 'Overdue',
    assignedBy: 'Cmdr. Reyes',
    dueDate: '2026-03-17',
    issueRef: 'ISS-049',
    region: 'River Basin South',
  },
  {
    id: 'ACT-020',
    title: 'Issue stop-work order — Perimeter West',
    description: 'Serve legal notice to contractors engaged in unauthorised construction. Coordinate with regional authority.',
    priority: 'MEDIUM',
    status: 'Assigned',
    assignedBy: 'Cmdr. Walsh',
    dueDate: '2026-03-20',
    issueRef: 'ISS-048',
    region: 'Urban Perimeter West',
  },
  {
    id: 'ACT-019',
    title: 'Inspect flood barriers — River Basin South (follow-up)',
    description: 'Ground truth verification of flood extent detected by Sentinel-2 analysis. Document barrier integrity and submit photographic evidence.',
    priority: 'HIGH',
    status: 'In Progress',
    assignedBy: 'Cmdr. Reyes',
    dueDate: '2026-03-19',
    issueRef: 'ISS-044',
    region: 'River Basin South',
  },
  {
    id: 'ACT-018',
    title: 'Submit environmental compliance report',
    description: 'Compile monthly compliance report including boundary violations detected in satellite imagery. Coordinate with legal team.',
    priority: 'MEDIUM',
    status: 'Done',
    assignedBy: 'Cmdr. Walsh',
    dueDate: '2026-03-17',
    issueRef: 'ISS-043',
    region: 'Eco Reserve 12',
  },
  {
    id: 'ACT-017',
    title: 'Monitor vegetation recovery — Zone Delta-3',
    description: 'Weekly ground observation of burn area. Compare with NDVI satellite readings. Report anomalies within 4 hours.',
    priority: 'LOW',
    status: 'Done',
    assignedBy: 'Cmdr. Reyes',
    dueDate: '2026-03-16',
    issueRef: 'ISS-045',
    region: 'Zone Delta-3',
  },
  {
    id: 'ACT-016',
    title: 'Update asset registry — Port Alpha',
    description: 'Cross-reference new imagery data with existing asset records. Flag any unregistered structures.',
    priority: 'LOW',
    status: 'Done',
    assignedBy: 'Cmdr. Walsh',
    dueDate: '2026-03-15',
    issueRef: 'ISS-039',
    region: 'Port Alpha',
  },
];

const priorityStyles: Record<Priority, string> = {
  HIGH: 'bg-red-900/40 text-red-300 border border-red-700/50',
  MEDIUM: 'bg-amber-900/40 text-amber-300 border border-amber-700/50',
  LOW: 'bg-[#1a1a1a] text-gray-400 border border-[#333]',
};

const statusStyles: Record<ActionStatus, string> = {
  Assigned: 'bg-[#005288]/20 text-[#4d9fcd] border border-[#005288]/40',
  'In Progress': 'bg-amber-900/30 text-amber-300 border border-amber-700/40',
  Done: 'bg-emerald-900/30 text-emerald-400 border border-emerald-700/40',
  Overdue: 'bg-red-900/40 text-red-400 border border-red-700/50',
};

type Filter = 'All' | ActionStatus;
const filters: Filter[] = ['All', 'Assigned', 'In Progress', 'Done', 'Overdue'];

export default function MyActionsPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<Filter>('All');
  const [completed, setCompleted] = useState<Set<string>>(new Set());

  const assigned = actions.filter((a) => a.status === 'Assigned').length;
  const inProgress = actions.filter((a) => a.status === 'In Progress').length;
  const doneToday = actions.filter((a) => a.status === 'Done').length;
  const overdue = actions.filter((a) => a.status === 'Overdue').length;

  const filtered = filter === 'All' ? actions : actions.filter((a) => a.status === filter);

  const statStrip = [
    { label: 'Assigned', value: assigned, color: 'text-[#4d9fcd]', icon: <Flag size={16} /> },
    { label: 'In Progress', value: inProgress, color: 'text-amber-400', icon: <Clock size={16} /> },
    { label: 'Completed Today', value: doneToday, color: 'text-emerald-400', icon: <CheckSquare size={16} /> },
    { label: 'Overdue', value: overdue, color: 'text-red-400', icon: <AlertCircle size={16} /> },
  ];

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      <div>
        <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">My Actions</h2>
        <p className="text-gray-500 text-sm mt-1">Field tasks assigned to {user?.name ?? 'you'}</p>
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {statStrip.map((s) => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className={s.color}>{s.icon}</span>
            </div>
            <div className="text-2xl font-bold text-white">{s.value}</div>
            <div className="text-xs font-semibold tracking-widest uppercase text-gray-500 mt-0.5">{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {filters.map((f) => (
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

      {/* Action cards */}
      <div className="flex flex-col gap-4">
        {filtered.map((item) => {
          const isDone = item.status === 'Done' || completed.has(item.id);
          return (
            <Card key={item.id} className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-xs text-gray-600 font-mono">{item.id}</span>
                    <span className={`text-xs font-bold tracking-widest uppercase px-2 py-0.5 ${priorityStyles[item.priority]}`}>
                      {item.priority}
                    </span>
                    <span className={`text-xs font-semibold tracking-wide uppercase px-2 py-0.5 ${statusStyles[item.status]}`}>
                      {isDone ? 'Done' : item.status}
                    </span>
                  </div>
                  <h3 className="text-white text-sm font-semibold mb-1">{item.title}</h3>
                  <p className="text-gray-500 text-xs leading-relaxed mb-3">{item.description}</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-600">
                    <span className="flex items-center gap-1">
                      <User size={11} />
                      Assigned by: {item.assignedBy}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar size={11} />
                      Due: {item.dueDate}
                    </span>
                    <span className="text-[#4d9fcd]">Ref: {item.issueRef}</span>
                    <span className="text-gray-600">Region: {item.region}</span>
                  </div>
                </div>
                <div className="flex sm:flex-col gap-2 shrink-0">
                  {!isDone && (
                    <Button
                      size="sm"
                      onClick={() => setCompleted((prev) => new Set([...prev, item.id]))}
                    >
                      Mark Complete
                    </Button>
                  )}
                  <Button size="sm" variant="secondary">Details</Button>
                </div>
              </div>
            </Card>
          );
        })}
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
