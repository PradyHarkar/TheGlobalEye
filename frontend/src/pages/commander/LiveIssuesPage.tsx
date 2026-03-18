import { useState } from 'react';
import { AlertTriangle, MapPin, Clock } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

type Severity = 'Critical' | 'High' | 'Medium' | 'Low';

interface Issue {
  id: string;
  title: string;
  location: string;
  severity: Severity;
  detectedAt: string;
}

const issues: Issue[] = [
  { id: 'ISS-051', title: 'Unauthorized perimeter breach detected', location: 'Eco Reserve 12 — Sector B', severity: 'Critical', detectedAt: '08:14 today' },
  { id: 'ISS-050', title: 'Wildfire ignition point — rapid spread risk', location: 'Zone Delta-3', severity: 'Critical', detectedAt: '07:52 today' },
  { id: 'ISS-049', title: 'Flood barrier integrity compromised', location: 'River Basin South', severity: 'Critical', detectedAt: '06:33 today' },
  { id: 'ISS-048', title: 'Illegal construction detected via imagery', location: 'Urban Perimeter West', severity: 'High', detectedAt: 'Yesterday 22:10' },
  { id: 'ISS-047', title: 'Significant NDVI drop — crop stress indicator', location: 'Agricultural Zone C', severity: 'Medium', detectedAt: 'Yesterday 18:40' },
];

const severityStyles: Record<Severity, string> = {
  Critical: 'bg-red-900/40 text-red-400 border border-red-700/50',
  High: 'bg-amber-900/40 text-amber-400 border border-amber-700/50',
  Medium: 'bg-yellow-900/30 text-yellow-400 border border-yellow-700/40',
  Low: 'bg-emerald-900/30 text-emerald-400 border border-emerald-700/40',
};

type Filter = 'All' | Severity;
const filters: Filter[] = ['All', 'Critical', 'High', 'Medium', 'Low'];

export default function LiveIssuesPage() {
  const [activeFilter, setActiveFilter] = useState<Filter>('All');

  const filtered = activeFilter === 'All' ? issues : issues.filter((i) => i.severity === activeFilter);
  const criticalCount = issues.filter((i) => i.severity === 'Critical').length;

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      <div>
        <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">Live Issues</h2>
        <p className="text-gray-500 text-sm mt-1">Real-time incident monitoring and command dispatch</p>
      </div>

      {/* Alert banner */}
      <div className="flex items-center gap-3 px-5 py-3 border border-red-700/60 bg-red-900/20">
        <AlertTriangle size={16} className="text-red-400 shrink-0" />
        <span className="text-red-400 text-xs font-bold tracking-[0.15em] uppercase">
          {criticalCount} Critical Issue{criticalCount !== 1 ? 's' : ''} Require Immediate Attention
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: issues list */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {/* Filter pills */}
          <div className="flex gap-2 flex-wrap">
            {filters.map((f) => (
              <button
                key={f}
                onClick={() => setActiveFilter(f)}
                className={[
                  'px-4 py-1.5 text-xs font-bold tracking-widest uppercase border transition-all',
                  activeFilter === f
                    ? 'bg-white text-black border-white'
                    : 'bg-transparent text-gray-400 border-[#333] hover:border-gray-400 hover:text-white',
                ].join(' ')}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Issues */}
          <div className="flex flex-col gap-3">
            {filtered.map((issue) => (
              <Card key={issue.id} className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="text-xs text-gray-600 font-mono">{issue.id}</span>
                      <span className={`text-xs font-bold tracking-widest uppercase px-2 py-0.5 ${severityStyles[issue.severity]}`}>
                        {issue.severity}
                      </span>
                    </div>
                    <p className="text-white text-sm font-semibold mb-1">{issue.title}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <MapPin size={11} />
                        {issue.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={11} />
                        Detected: {issue.detectedAt}
                      </span>
                    </div>
                  </div>
                  <Button size="sm" variant="secondary" className="shrink-0">
                    Assign Action
                  </Button>
                </div>
              </Card>
            ))}

            {filtered.length === 0 && (
              <div className="flex flex-col items-center py-12 text-gray-600">
                <AlertTriangle size={28} className="mb-3 text-[#222]" />
                <p className="text-sm tracking-wide">No issues in this category</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: map placeholder */}
        <div className="lg:col-span-1">
          <div
            className="h-full min-h-64 border border-[#222] bg-[#050505] flex flex-col items-center justify-center gap-3 relative overflow-hidden"
            style={{
              backgroundImage:
                'linear-gradient(rgba(0,82,136,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(0,82,136,0.07) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          >
            <MapPin size={24} className="text-[#005288]" />
            <div className="text-center px-4">
              <p className="text-[#005288] text-xs font-bold tracking-[0.2em] uppercase mb-1">Live Map Feed</p>
              <p className="text-gray-600 text-xs tracking-widest">— Connecting...</p>
            </div>
            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs text-red-400 tracking-widest uppercase">Live</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
