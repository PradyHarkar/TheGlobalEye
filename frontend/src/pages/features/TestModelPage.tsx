import { useState, useRef } from 'react';
import { FlaskConical, Camera, Trash2, AlertCircle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { BoundingBoxOverlay } from '../../components/BoundingBoxOverlay';
import { useAuth } from '../../contexts/AuthContext';
import { analyzeImage, classLabel, confidenceColor } from '../../lib/sagemaker/client';
import type { Detection, AnalyzeResponse } from '../../lib/sagemaker/client';

interface TestRun {
  id: string;
  filename: string;
  preview: string;
  detections: Detection[];
  createdAt: string;
  sagemakerEnabled: boolean;
}

export default function TestModelPage() {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<TestRun[]>([]);
  const [activeResult, setActiveResult] = useState<TestRun | null>(null);

  const handleFile = (f: File) => {
    if (!f.type.startsWith('image/')) {
      setError('Only image files are supported.');
      return;
    }
    setError(null);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setActiveResult(null);
  };

  const handleAnalyze = async () => {
    if (!file || !user) return;
    setAnalyzing(true);
    setError(null);
    try {
      const { fetchAuthSession } = await import('aws-amplify/auth');
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken?.toString() ?? '';

      const res: AnalyzeResponse = await analyzeImage({
        file,
        userId: user.id,
        orgId: user.orgId ?? 'default',
        testMode: true,
        idToken,
      });

      const run: TestRun = {
        id: res.detectionId ?? res.inspectionId ?? Date.now().toString(),
        filename: file.name,
        preview: preview!,
        detections: res.detections,
        createdAt: res.createdAt,
        sagemakerEnabled: res.sagemakerEnabled,
      };

      setActiveResult(run);
      setHistory((prev) => [run, ...prev]);
      setFile(null);
      setPreview(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Detection failed. Try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    setActiveResult(null);
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <FlaskConical size={20} className="text-amber-400" />
          <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">Test Model</h2>
          <span className="text-xs bg-amber-900/30 text-amber-400 border border-amber-900/40 px-2 py-0.5 tracking-widest">DEV</span>
        </div>
        <p className="text-gray-500 text-sm">
          Upload iPhone photos or test images to validate model detections before using in production
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload */}
        <div className="flex flex-col gap-4">
          {/* Camera capture — works natively on iPhone Safari */}
          <div
            className="border-2 border-dashed border-[#333] hover:border-[#555] flex flex-col items-center justify-center cursor-pointer transition-all p-8 min-h-48"
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
            aria-label="Upload or capture test image"
          >
            {preview ? (
              <img src={preview} alt="Selected" className="max-h-48 object-contain" />
            ) : (
              <>
                <Camera size={36} className="text-[#333] mb-4" />
                <p className="text-gray-500 text-sm text-center">Tap to take photo or choose from library</p>
                <p className="text-gray-700 text-xs text-center mt-1">Works with iPhone camera</p>
              </>
            )}
            {/* capture="environment" triggers rear camera on mobile */}
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
          </div>

          {file && (
            <div className="bg-[#0a0a0a] border border-[#1a1a1a] px-3 py-2 text-xs">
              <span className="text-gray-500">File: </span>
              <span className="text-white">{file.name}</span>
              <span className="text-gray-600 ml-2">({(file.size / 1024).toFixed(0)} KB)</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 text-red-400 text-xs border border-red-900/40 bg-red-950/20 px-3 py-2">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <Button
            onClick={handleAnalyze}
            loading={analyzing}
            disabled={!file || analyzing}
            size="lg"
            className="w-full"
          >
            {analyzing ? 'Running Detection...' : 'Test Detection'}
          </Button>
        </div>

        {/* Active result */}
        <Card className="p-5 flex flex-col gap-4 min-h-64">
          {activeResult ? (
            <>
              <div className="text-xs font-bold tracking-[0.25em] uppercase text-gray-400">Latest Result</div>
              <div className="border border-[#222] overflow-hidden bg-[#0a0a0a]">
                <BoundingBoxOverlay src={activeResult.preview} detections={activeResult.detections} className="w-full" />
              </div>
              <div className="flex flex-col gap-2">
                {activeResult.detections.length === 0 ? (
                  <p className="text-gray-600 text-sm">No detections — model found no defects in this image.</p>
                ) : (
                  activeResult.detections.map((det, i) => (
                    <div key={i} className="flex items-center gap-3 bg-[#0a0a0a] border border-[#1a1a1a] px-3 py-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: confidenceColor(det.confidence) }} />
                      <span className="text-white text-sm flex-1">{classLabel(det.class)}</span>
                      <span className="text-xs font-mono" style={{ color: confidenceColor(det.confidence) }}>
                        {(det.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))
                )}
              </div>
              {!activeResult.sagemakerEnabled && (
                <p className="text-gray-700 text-xs">Dev mode · mock detections (SageMaker not yet enabled)</p>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <FlaskConical size={32} className="text-[#222] mb-3" />
              <p className="text-gray-600 text-sm">Upload an image and run detection to see results here</p>
            </div>
          )}
        </Card>
      </div>

      {/* Test history */}
      {history.length > 0 && (
        <Card
          header={
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-bold tracking-[0.25em] uppercase text-gray-400">
                Test History ({history.length})
              </span>
              <button
                onClick={clearHistory}
                className="flex items-center gap-1.5 text-gray-600 hover:text-red-400 text-xs tracking-widest uppercase transition-colors"
              >
                <Trash2 size={12} />
                Clear
              </button>
            </div>
          }
        >
          <div className="divide-y divide-[#1a1a1a]">
            {history.map((run) => (
              <button
                key={run.id}
                onClick={() => setActiveResult(run)}
                className={`w-full flex items-center gap-4 px-5 py-3 hover:bg-[#0a0a0a] transition-colors text-left ${activeResult?.id === run.id ? 'bg-[#0a0a0a]' : ''}`}
              >
                <img src={run.preview} alt={run.filename} className="w-12 h-12 object-cover border border-[#222] shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-white text-sm truncate">{run.filename}</div>
                  <div className="text-gray-600 text-xs mt-0.5">
                    {run.detections.length} detection{run.detections.length !== 1 ? 's' : ''} ·{' '}
                    {new Date(run.createdAt).toLocaleTimeString()}
                    {!run.sagemakerEnabled && ' · mock'}
                  </div>
                </div>
                <div className="flex gap-1 flex-wrap justify-end shrink-0 max-w-32">
                  {run.detections.slice(0, 2).map((d, i) => (
                    <span
                      key={i}
                      className="text-[10px] px-1.5 py-0.5"
                      style={{ border: `1px solid ${confidenceColor(d.confidence)}`, color: confidenceColor(d.confidence) }}
                    >
                      {classLabel(d.class).split(' ')[0]}
                    </span>
                  ))}
                  {run.detections.length > 2 && (
                    <span className="text-gray-600 text-[10px]">+{run.detections.length - 2}</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
