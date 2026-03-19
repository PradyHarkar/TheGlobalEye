import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ScanEye, Upload, AlertCircle, CheckCircle2, ChevronRight } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { BoundingBoxOverlay } from '../../components/BoundingBoxOverlay';
import { useAuth } from '../../contexts/AuthContext';
import { analyzeImage, classLabel, confidenceColor } from '../../lib/sagemaker/client';
import type { Detection, AnalyzeResponse } from '../../lib/sagemaker/client';

type Step = 'upload' | 'analyzing' | 'results';

export default function AnalyzeFootagePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');

  const handleFile = (f: File) => {
    if (!f.type.startsWith('image/')) {
      setError('Only image files are supported (JPEG, PNG, TIFF).');
      return;
    }
    if (f.size > 52_428_800) {
      setError('File size must be under 50 MB.');
      return;
    }
    setError(null);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    setStep('upload');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFile(dropped);
  };

  const handleAnalyze = async () => {
    if (!file || !user) return;
    setStep('analyzing');
    setError(null);
    try {
      // Get Cognito ID token from Amplify session
      const { fetchAuthSession } = await import('aws-amplify/auth');
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken?.toString() ?? '';

      const res = await analyzeImage({
        file,
        userId: user.id,
        orgId: user.orgId ?? 'default',
        testMode: false,
        latitude: lat ? parseFloat(lat) : undefined,
        longitude: lng ? parseFloat(lng) : undefined,
        idToken,
      });
      setResult(res);
      setStep('results');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed. Please try again.');
      setStep('upload');
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
    setStep('upload');
    setLat('');
    setLng('');
  };

  const highConfidence = (result?.detections ?? []).filter((d) => d.confidence >= 0.75);
  const hasIssues = highConfidence.length > 0;

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <ScanEye size={20} className="text-[#4d9fcd]" />
          <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">Analyze Footage</h2>
        </div>
        <p className="text-gray-500 text-sm">
          Upload drone or satellite imagery to detect infrastructure defects via ML model
        </p>
      </div>

      {/* Progress steps */}
      <div className="flex items-center gap-2 text-xs tracking-widest uppercase">
        {(['upload', 'analyzing', 'results'] as Step[]).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            {i > 0 && <ChevronRight size={12} className="text-[#333]" />}
            <span className={step === s ? 'text-[#4d9fcd] font-bold' : step === 'results' && i < 2 ? 'text-gray-600' : 'text-[#444]'}>
              {s}
            </span>
          </div>
        ))}
      </div>

      {/* Upload panel */}
      {step !== 'results' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Drop zone */}
          <div
            className={[
              'border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all min-h-64',
              dragging ? 'border-[#005288] bg-[#005288]/10' : 'border-[#333] hover:border-[#555]',
              preview ? 'p-0 overflow-hidden' : 'p-8',
            ].join(' ')}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
            aria-label="Upload image for analysis"
          >
            {preview ? (
              <img src={preview} alt="Selected" className="w-full h-full object-contain" style={{ minHeight: 256 }} />
            ) : (
              <>
                <Upload size={36} className="text-[#333] mb-4" />
                <p className="text-gray-500 text-sm text-center">Drop image here or click to browse</p>
                <p className="text-gray-700 text-xs text-center mt-1">JPEG, PNG, TIFF · Max 50 MB</p>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
          </div>

          {/* Options */}
          <Card className="p-5 flex flex-col gap-5">
            <div>
              <div className="text-xs font-bold tracking-[0.25em] uppercase text-gray-400 mb-3">GPS Coordinates (optional)</div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-600 uppercase tracking-widest">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="-37.8136"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    className="bg-[#111] border border-[#222] text-white text-sm px-3 py-2 outline-none focus:border-[#005288] transition-all"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-600 uppercase tracking-widest">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="144.9631"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    className="bg-[#111] border border-[#222] text-white text-sm px-3 py-2 outline-none focus:border-[#005288] transition-all"
                  />
                </div>
              </div>
            </div>

            {file && (
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-3">
                <div className="text-xs text-gray-600 mb-1">Selected file</div>
                <div className="text-white text-sm truncate">{file.name}</div>
                <div className="text-gray-600 text-xs mt-1">{(file.size / 1024).toFixed(0)} KB · {file.type || 'image'}</div>
              </div>
            )}

            <div className="mt-auto flex flex-col gap-2">
              <Button
                onClick={handleAnalyze}
                loading={step === 'analyzing'}
                disabled={!file || step === 'analyzing'}
                size="lg"
                className="w-full"
              >
                {step === 'analyzing' ? 'Analysing...' : 'Run Detection'}
              </Button>
              {file && (
                <button onClick={reset} className="text-gray-600 hover:text-gray-400 text-xs tracking-widest uppercase transition-colors text-center">
                  Clear
                </button>
              )}
            </div>

            {error && (
              <div className="flex items-start gap-2 text-red-400 text-xs border border-red-900/40 bg-red-950/20 px-3 py-2">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Results */}
      {step === 'results' && result && preview && (
        <div className="flex flex-col gap-6">
          {/* Status banner */}
          <div className={`flex items-center gap-3 px-4 py-3 border ${hasIssues ? 'border-red-900/40 bg-red-950/20' : 'border-emerald-900/40 bg-emerald-950/20'}`}>
            {hasIssues ? (
              <AlertCircle size={16} className="text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            )}
            <div>
              <div className={`text-sm font-semibold ${hasIssues ? 'text-red-400' : 'text-emerald-400'}`}>
                {hasIssues ? `${highConfidence.length} high-confidence issue${highConfidence.length > 1 ? 's' : ''} detected` : 'No high-confidence issues detected'}
              </div>
              <div className="text-gray-600 text-xs mt-0.5">
                {result.detections.length} total detection{result.detections.length !== 1 ? 's' : ''} · Inspection ID: {result.inspectionId ?? result.detectionId}
                {!result.sagemakerEnabled && ' · Dev mode (mock detections)'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Annotated image */}
            <div className="flex flex-col gap-2">
              <div className="text-xs font-bold tracking-[0.25em] uppercase text-gray-400">Detection Overlay</div>
              <div className="border border-[#222] overflow-hidden bg-[#0a0a0a]">
                <BoundingBoxOverlay src={preview} detections={result.detections} className="w-full" />
              </div>
            </div>

            {/* Detections list */}
            <Card className="p-5 flex flex-col gap-4">
              <div className="text-xs font-bold tracking-[0.25em] uppercase text-gray-400">Detections</div>
              {result.detections.length === 0 ? (
                <p className="text-gray-600 text-sm">No defects detected in this image.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {result.detections.map((det: Detection, i: number) => (
                    <div key={i} className="flex items-center gap-3 bg-[#0a0a0a] border border-[#1a1a1a] px-3 py-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: confidenceColor(det.confidence) }}
                      />
                      <span className="text-white text-sm flex-1">{classLabel(det.class)}</span>
                      <span className="text-xs font-mono" style={{ color: confidenceColor(det.confidence) }}>
                        {(det.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Legend */}
              <div className="border-t border-[#1a1a1a] pt-3 flex flex-wrap gap-3 text-xs text-gray-600">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500" />≥75% high</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" />≥50% medium</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-gray-500" />&lt;50% low</span>
              </div>
            </Card>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button onClick={reset} variant="secondary">Analyze another</Button>
            {result.inspectionId && (
              <Button onClick={() => navigate(`/inspections/${result.inspectionId}`, { state: { result, preview } })}>
                View full report
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
