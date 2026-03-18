import { BarChart2, Clock, Globe, FileText, Download, Plus } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

type ReportType = 'Vegetation' | 'Urban' | 'Water' | 'Change';
type ReportStatus = 'Ready' | 'Processing';

interface Report {
  id: string;
  title: string;
  date: string;
  region: string;
  type: ReportType;
  status: ReportStatus;
}

const reports: Report[] = [
  { id: 'RPT-042', title: 'Northern Corridor — Monthly NDVI Summary', date: '2026-03-17', region: 'Northern Corridor', type: 'Vegetation', status: 'Ready' },
  { id: 'RPT-041', title: 'Urban Sprawl Detection — Q1 2026', date: '2026-03-15', region: 'Urban Perimeter', type: 'Urban', status: 'Ready' },
  { id: 'RPT-040', title: 'Water Body Change Analysis — River Basins', date: '2026-03-14', region: 'River Basin South', type: 'Water', status: 'Ready' },
  { id: 'RPT-039', title: 'Multi-Region Change Detection Report', date: '2026-03-18', region: 'All Regions', type: 'Change', status: 'Processing' },
  { id: 'RPT-038', title: 'Eco Reserve 12 — Vegetation Stress Report', date: '2026-03-12', region: 'Eco Reserve 12', type: 'Vegetation', status: 'Ready' },
];

const stats = [
  { label: 'Reports Generated', value: 42, icon: <FileText size={18} />, color: 'text-[#4d9fcd]' },
  { label: 'Pending Review', value: 7, icon: <Clock size={18} />, color: 'text-amber-400' },
  { label: 'Avg Resolution Time', value: '2.4h', icon: <BarChart2 size={18} />, color: 'text-emerald-400' },
  { label: 'Regions Covered', value: 12, icon: <Globe size={18} />, color: 'text-purple-400' },
];

const typeStyles: Record<ReportType, string> = {
  Vegetation: 'bg-emerald-900/30 text-emerald-400 border border-emerald-700/40',
  Urban: 'bg-amber-900/30 text-amber-400 border border-amber-700/40',
  Water: 'bg-[#005288]/20 text-[#4d9fcd] border border-[#005288]/40',
  Change: 'bg-purple-900/30 text-purple-400 border border-purple-700/40',
};

const statusStyles: Record<ReportStatus, string> = {
  Ready: 'bg-emerald-900/30 text-emerald-400 border border-emerald-700/40',
  Processing: 'bg-amber-900/30 text-amber-300 border border-amber-700/40',
};

export default function ReportsPage() {
  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">Reports</h2>
          <p className="text-gray-500 text-sm mt-1">Generated analysis reports and downloadable summaries</p>
        </div>
        <Button>
          <Plus size={13} className="inline mr-1.5" />
          Generate New Report
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-start justify-between mb-3">
              <span className={s.color}>{s.icon}</span>
            </div>
            <div className="text-2xl font-bold text-white mb-0.5">{s.value}</div>
            <div className="text-xs font-semibold tracking-widest uppercase text-gray-400">{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Reports list */}
      <Card
        header={
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">All Reports</span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Report</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Date</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Region</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Type</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Status</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#111]">
              {reports.map((r) => (
                <tr key={r.id} className="hover:bg-[#0a0a0a] transition-colors">
                  <td className="px-5 py-3">
                    <div>
                      <span className="text-gray-600 font-mono text-xs">{r.id}</span>
                      <p className="text-gray-200 font-medium mt-0.5">{r.title}</p>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-gray-500 font-mono">{r.date}</td>
                  <td className="px-5 py-3 text-gray-400">{r.region}</td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 font-bold tracking-widest uppercase ${typeStyles[r.type]}`}>
                      {r.type}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 font-bold tracking-widest uppercase ${statusStyles[r.status]}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    {r.status === 'Ready' && (
                      <button className="flex items-center gap-1 text-[#4d9fcd] hover:text-white transition-colors font-semibold tracking-wide">
                        <Download size={12} />
                        Download
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
