import { useState, useRef } from 'react';
import { Upload, Layers, AlertCircle, TrendingUp } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

type DataSource = 'local' | 'sentinel2' | 'planet' | 'custom' | 'fabric';

const dataSources: { value: DataSource; label: string; available: boolean }[] = [
  { value: 'local', label: 'Local Files', available: true },
  { value: 'sentinel2', label: 'Sentinel-2 (ESA Copernicus)', available: false },
  { value: 'planet', label: 'Planet Labs', available: false },
  { value: 'custom', label: 'Custom Upload', available: false },
  { value: 'fabric', label: 'Microsoft Fabric', available: false },
];

interface MockInsights {
  changeDetection: number;
  ndvi: number;
  urbanExpansion: number;
  waterStatus: string;
}

function generateMockInsights(): MockInsights {
  return {
    changeDetection: Math.round(Math.random() * 30 + 5),
    ndvi: parseFloat((Math.random() * 0.4 + 0.2).toFixed(3)),
    urbanExpansion: parseFloat((Math.random() * 8 + 1).toFixed(1)),
    waterStatus: Math.random() > 0.5 ? 'Stable' : 'Slight reduction detected',
  };
}

interface ImagePanel {
  label: string;
  sublabel: string;
}

function DropZone({
  panel,
  file,
  preview,
  onFile,
}: {
  panel: ImagePanel;
  file: File | null;
  preview: string | null;
  onFile: (f: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && dropped.type.startsWith('image/')) {
      onFile(dropped);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-bold tracking-[0.3em] uppercase text-gray-400">{panel.label}</div>
      <div className="text-xs text-gray-600 mb-1">{panel.sublabel}</div>
      <div
        className={[
          'border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all min-h-64',
          dragging ? 'border-[#005288] bg-[#005288]/10' : 'border-[#333] hover:border-[#555]',
          preview ? 'p-0 overflow-hidden' : 'p-6',
        ].join(' ')}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        role="button"
        tabIndex={0}
        aria-label={`Upload ${panel.label} image`}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
      >
        {preview ? (
          <img
            src={preview}
            alt={panel.label}
            className="w-full h-full object-cover"
            style={{ minHeight: 256 }}
          />
        ) : (
          <>
            <Upload size={32} className="text-[#333] mb-3" />
            <p className="text-gray-500 text-sm text-center">Drop image here or click to browse</p>
            <p className="text-gray-700 text-xs text-center mt-1">PNG, JPG, TIFF — Max 50MB</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
          }}
        />
      </div>
      {file && (
        <p className="text-xs text-[#4d9fcd] truncate">
          {file.name} ({(file.size / 1024).toFixed(0)} KB)
        </p>
      )}
    </div>
  );
}

export default function CompareImages() {
  const [dataSource, setDataSource] = useState<DataSource>('local');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [previewA, setPreviewA] = useState<string | null>(null);
  const [previewB, setPreviewB] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [insights, setInsights] = useState<MockInsights | null>(null);

  const handleFileA = (f: File) => {
    setFileA(f);
    setPreviewA(URL.createObjectURL(f));
    setInsights(null);
  };

  const handleFileB = (f: File) => {
    setFileB(f);
    setPreviewB(URL.createObjectURL(f));
    setInsights(null);
  };

  const handleAnalyze = async () => {
    if (!fileA || !fileB) return;
    setAnalyzing(true);
    setInsights(null);
    await new Promise((r) => setTimeout(r, 1500));
    setInsights(generateMockInsights());
    setAnalyzing(false);
  };

  const canAnalyze = !!fileA && !!fileB;

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <Layers size={20} className="text-[#4d9fcd]" />
          <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">Imagery Analysis</h2>
        </div>
        <p className="text-gray-500 text-sm">Compare and analyze satellite/drone imagery across timelines</p>
      </div>

      {/* Controls */}
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex flex-col gap-1.5 flex-1">
            <label className="text-xs font-semibold tracking-widest uppercase text-gray-400">Data Source</label>
            <select
              value={dataSource}
              onChange={(e) => setDataSource(e.target.value as DataSource)}
              className="bg-[#111] text-white border border-[#222] px-4 py-3 text-sm outline-none focus:border-[#005288] transition-all"
            >
              {dataSources.map((s) => (
                <option key={s.value} value={s.value} disabled={!s.available}>
                  {s.label}{!s.available ? ' (Coming Soon)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold tracking-widest uppercase text-gray-400">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-[#111] text-white border border-[#222] px-4 py-3 text-sm outline-none focus:border-[#005288] transition-all"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold tracking-widest uppercase text-gray-400">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-[#111] text-white border border-[#222] px-4 py-3 text-sm outline-none focus:border-[#005288] transition-all"
            />
          </div>
        </div>
        {dataSource !== 'local' && (
          <div className="mt-3 flex items-center gap-2 text-amber-400 text-xs">
            <AlertCircle size={12} />
            <span>This data source requires pipeline integration. Switch to Local Files for MVP.</span>
          </div>
        )}
      </Card>

      {/* Image panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <DropZone
          panel={{ label: 'Before / Source A', sublabel: 'Baseline or earlier imagery' }}
          file={fileA}
          preview={previewA}
          onFile={handleFileA}
        />
        <DropZone
          panel={{ label: 'After / Source B', sublabel: 'Current or comparison imagery' }}
          file={fileB}
          preview={previewB}
          onFile={handleFileB}
        />
      </div>

      {/* Analyze button */}
      <div className="flex justify-center">
        <Button
          onClick={handleAnalyze}
          loading={analyzing}
          disabled={!canAnalyze}
          size="lg"
          className="min-w-48"
        >
          {analyzing ? 'Analyzing...' : 'Analyze'}
        </Button>
      </div>

      {!canAnalyze && (
        <p className="text-center text-gray-600 text-xs tracking-wide">
          Upload both images to enable analysis
        </p>
      )}

      {/* Mock insights panel */}
      {insights && (
        <Card
          header={
            <div className="flex items-center gap-2">
              <TrendingUp size={14} className="text-[#4d9fcd]" />
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Analysis Results</span>
            </div>
          }
        >
          <div className="p-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4">
                <div className="text-2xl font-bold text-white">{insights.changeDetection}%</div>
                <div className="text-xs font-semibold tracking-widest uppercase text-gray-500 mt-1">Change Detected</div>
                <div className="text-xs text-gray-700 mt-1">Pixel-level delta</div>
              </div>
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4">
                <div className="text-2xl font-bold text-emerald-400">{insights.ndvi}</div>
                <div className="text-xs font-semibold tracking-widest uppercase text-gray-500 mt-1">NDVI (Mock)</div>
                <div className="text-xs text-gray-700 mt-1">Vegetation index</div>
              </div>
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4">
                <div className="text-2xl font-bold text-amber-400">+{insights.urbanExpansion}%</div>
                <div className="text-xs font-semibold tracking-widest uppercase text-gray-500 mt-1">Urban Expansion</div>
                <div className="text-xs text-gray-700 mt-1">Built area change</div>
              </div>
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4">
                <div className="text-sm font-bold text-[#4d9fcd] mt-1">{insights.waterStatus}</div>
                <div className="text-xs font-semibold tracking-widest uppercase text-gray-500 mt-1">Water Bodies</div>
                <div className="text-xs text-gray-700 mt-1">Surface water change</div>
              </div>
            </div>
            <div className="border border-[#1a1a1a] px-4 py-3 flex items-center gap-2">
              <AlertCircle size={14} className="text-gray-600 shrink-0" />
              <p className="text-gray-600 text-xs leading-relaxed">
                These results are illustrative mock values. Full spectral analysis, ML-based change detection, and validated indices require data pipeline integration with Sentinel-2 or Planet Labs APIs.
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
