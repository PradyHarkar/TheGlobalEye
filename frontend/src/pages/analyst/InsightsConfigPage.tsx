import { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

const insightTypes = [
  { id: 'ndvi', label: 'Vegetation Index (NDVI)' },
  { id: 'urban', label: 'Urban Expansion' },
  { id: 'water', label: 'Water Body Changes' },
  { id: 'land', label: 'Land Use Classification' },
  { id: 'atmos', label: 'Atmospheric Analysis' },
  { id: 'change', label: 'Change Detection' },
];

type ReportFormat = 'dashboard' | 'email' | 'both';
type Frequency = 'realtime' | 'hourly' | 'daily' | 'weekly';

export default function InsightsConfigPage() {
  const [checked, setChecked] = useState<Record<string, boolean>>({
    ndvi: true,
    change: true,
  });
  const [format, setFormat] = useState<ReportFormat>('dashboard');
  const [frequency, setFrequency] = useState<Frequency>('daily');
  const [saved, setSaved] = useState(false);

  function toggleCheck(id: string) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleSave() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-6">
      <div>
        <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">Insights Configuration</h2>
        <p className="text-gray-500 text-sm mt-1">Control which analyses run and how results are delivered</p>
      </div>

      {/* Section 1: Insight Types */}
      <Card
        header={
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Insight Types</span>
        }
      >
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {insightTypes.map((it) => (
            <label
              key={it.id}
              className="flex items-center gap-3 cursor-pointer group"
            >
              <span
                className={[
                  'w-4 h-4 border flex items-center justify-center shrink-0 transition-colors',
                  checked[it.id]
                    ? 'bg-[#005288] border-[#005288]'
                    : 'bg-transparent border-[#333] group-hover:border-gray-500',
                ].join(' ')}
                onClick={() => toggleCheck(it.id)}
              >
                {checked[it.id] && (
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                    <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <input
                type="checkbox"
                checked={!!checked[it.id]}
                onChange={() => toggleCheck(it.id)}
                className="sr-only"
              />
              <span className="text-sm text-gray-300 group-hover:text-white transition-colors">{it.label}</span>
            </label>
          ))}
        </div>
      </Card>

      {/* Section 2: Output Preferences */}
      <Card
        header={
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Output Preferences</span>
        }
      >
        <div className="p-5 flex flex-col gap-3">
          {(
            [
              { value: 'dashboard', label: 'Dashboard Only' },
              { value: 'email', label: 'Email Report' },
              { value: 'both', label: 'Both' },
            ] as { value: ReportFormat; label: string }[]
          ).map((opt) => (
            <label key={opt.value} className="flex items-center gap-3 cursor-pointer group">
              <span
                className={[
                  'w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors',
                  format === opt.value
                    ? 'border-[#005288]'
                    : 'border-[#333] group-hover:border-gray-500',
                ].join(' ')}
                onClick={() => setFormat(opt.value)}
              >
                {format === opt.value && (
                  <span className="w-2 h-2 rounded-full bg-[#005288] block" />
                )}
              </span>
              <input
                type="radio"
                name="format"
                value={opt.value}
                checked={format === opt.value}
                onChange={() => setFormat(opt.value)}
                className="sr-only"
              />
              <span className="text-sm text-gray-300 group-hover:text-white transition-colors">{opt.label}</span>
            </label>
          ))}
        </div>
      </Card>

      {/* Section 3: Analysis Frequency */}
      <Card
        header={
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Analysis Frequency</span>
        }
      >
        <div className="p-5">
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as Frequency)}
            className="w-full bg-[#1a1a1a] border border-[#333] text-white text-sm px-3 py-2 focus:outline-none focus:border-[#005288] transition-colors"
          >
            <option value="realtime">Real-time</option>
            <option value="hourly">Hourly</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
        </div>
      </Card>

      <div className="flex items-center gap-4">
        <Button onClick={handleSave}>Save Configuration</Button>
        {saved && (
          <span className="text-xs text-emerald-400 font-semibold tracking-widest uppercase">
            Saved successfully
          </span>
        )}
      </div>
    </div>
  );
}
