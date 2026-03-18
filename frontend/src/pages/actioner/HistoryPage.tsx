import { useState } from 'react';
import { Download, CheckCircle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

interface HistoryRecord {
  id: string;
  title: string;
  completedDate: string;
  timeTaken: string;
  assignedBy: string;
  outcome: 'Resolved' | 'Escalated' | 'Partial';
}

const records: HistoryRecord[] = [
  { id: 'ACT-015', title: 'Update asset registry — Port Alpha', completedDate: '2026-03-15', timeTaken: '1h 20m', assignedBy: 'Cmdr. Walsh', outcome: 'Resolved' },
  { id: 'ACT-014', title: 'Submit storm damage report — Northern Corridor', completedDate: '2026-03-14', timeTaken: '3h 05m', assignedBy: 'Cmdr. Reyes', outcome: 'Resolved' },
  { id: 'ACT-013', title: 'Monitor vegetation — Zone Alpha-7', completedDate: '2026-03-13', timeTaken: '2h 30m', assignedBy: 'Cmdr. Walsh', outcome: 'Partial' },
  { id: 'ACT-012', title: 'Verify boundary markers — Eco Reserve 12', completedDate: '2026-03-12', timeTaken: '4h 15m', assignedBy: 'Cmdr. Reyes', outcome: 'Resolved' },
  { id: 'ACT-011', title: 'File compliance notice — Urban West', completedDate: '2026-03-11', timeTaken: '0h 45m', assignedBy: 'Cmdr. Walsh', outcome: 'Escalated' },
  { id: 'ACT-010', title: 'Sensor calibration — Zone Delta-3', completedDate: '2026-03-10', timeTaken: '1h 55m', assignedBy: 'Cmdr. Reyes', outcome: 'Resolved' },
  { id: 'ACT-009', title: 'Photograph infrastructure — Port Alpha Dock B', completedDate: '2026-03-09', timeTaken: '2h 00m', assignedBy: 'Cmdr. Walsh', outcome: 'Resolved' },
  { id: 'ACT-008', title: 'Coordinate evacuation drill — River Basin South', completedDate: '2026-03-08', timeTaken: '5h 30m', assignedBy: 'Cmdr. Reyes', outcome: 'Resolved' },
  { id: 'ACT-007', title: 'Issue perimeter warning — Eco Reserve 8', completedDate: '2026-03-07', timeTaken: '0h 30m', assignedBy: 'Cmdr. Walsh', outcome: 'Escalated' },
  { id: 'ACT-006', title: 'Inspect water sampling stations — Wetlands C', completedDate: '2026-03-06', timeTaken: '3h 45m', assignedBy: 'Cmdr. Reyes', outcome: 'Partial' },
];

const outcomeStyles: Record<HistoryRecord['outcome'], string> = {
  Resolved: 'bg-emerald-900/30 text-emerald-400 border border-emerald-700/40',
  Escalated: 'bg-amber-900/30 text-amber-400 border border-amber-700/40',
  Partial: 'bg-[#005288]/20 text-[#4d9fcd] border border-[#005288]/40',
};

export default function HistoryPage() {
  const [fromDate, setFromDate] = useState('2026-03-01');
  const [toDate, setToDate] = useState('2026-03-18');

  const filtered = records.filter((r) => r.completedDate >= fromDate && r.completedDate <= toDate);

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">Action History</h2>
          <p className="text-gray-500 text-sm mt-1">Completed field actions and their outcomes</p>
        </div>
        <Button variant="secondary">
          <Download size={13} className="inline mr-1.5" />
          Export CSV
        </Button>
      </div>

      {/* Date range filter */}
      <Card
        header={
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Date Range Filter</span>
        }
      >
        <div className="p-5 flex flex-wrap gap-4 items-center">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-600 tracking-widest uppercase">From</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="bg-[#1a1a1a] border border-[#333] text-white text-sm px-3 py-1.5 focus:outline-none focus:border-[#005288] transition-colors"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-600 tracking-widest uppercase">To</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-[#1a1a1a] border border-[#333] text-white text-sm px-3 py-1.5 focus:outline-none focus:border-[#005288] transition-colors"
            />
          </div>
          <div className="flex items-end pb-0.5">
            <span className="text-xs text-gray-500 tracking-wide">
              {filtered.length} record{filtered.length !== 1 ? 's' : ''} found
            </span>
          </div>
        </div>
      </Card>

      {/* History table */}
      <Card
        header={
          <div className="flex items-center gap-2">
            <CheckCircle size={13} className="text-emerald-400" />
            <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Completed Actions</span>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">ID</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Title</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Completed</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Time Taken</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Assigned By</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#111]">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-[#0a0a0a] transition-colors">
                  <td className="px-5 py-3 text-gray-600 font-mono">{r.id}</td>
                  <td className="px-5 py-3 text-gray-200">{r.title}</td>
                  <td className="px-5 py-3 text-gray-500 font-mono">{r.completedDate}</td>
                  <td className="px-5 py-3 text-gray-400">{r.timeTaken}</td>
                  <td className="px-5 py-3 text-gray-400">{r.assignedBy}</td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 font-bold tracking-widest uppercase ${outcomeStyles[r.outcome]}`}>
                      {r.outcome}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-gray-600">
                    No records found in selected date range
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
