import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowLeft, ScanEye, AlertCircle, MapPin } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { BoundingBoxOverlay } from '../../components/BoundingBoxOverlay';
import { DetectionMap } from '../../components/DetectionMap';
import { useAuth } from '../../contexts/AuthContext';
import { getInspection, classLabel, confidenceColor } from '../../lib/sagemaker/client';
import type { InspectionRecord } from '../../lib/sagemaker/client';

interface LocationState {
  result?: { inspectionId: string; detections: unknown[]; createdAt: string; sagemakerEnabled: boolean };
  preview?: string;
}

export default function InspectionDetailPage() {
  const { inspectionId } = useParams<{ inspectionId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const state = location.state as LocationState | null;
  const [inspection, setInspection] = useState<InspectionRecord | null>(null);
  const [preview] = useState<string | null>(state?.preview ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // If navigated from AnalyzeFootagePage with state, use that data directly
    if (state?.result && state.result.inspectionId === inspectionId) {
      setInspection(state.result as unknown as InspectionRecord);
      return;
    }

    // Otherwise fetch from API
    if (!inspectionId || !user) return;

    const fetchInspection = async () => {
      setLoading(true);
      setError(null);
      try {
        const { fetchAuthSession } = await import('aws-amplify/auth');
        const session = await fetchAuthSession();
        const idToken = session.tokens?.idToken?.toString() ?? '';
        const data = await getInspection(inspectionId, user.orgId ?? 'default', idToken);
        setInspection(data);
      } catch {
        setError('Could not load inspection. It may have been deleted or you may not have access.');
      } finally {
        setLoading(false);
      }
    };

    fetchInspection();
  }, [inspectionId, user, state]);

  const hasLocation = inspection && inspection.latitude != null && inspection.longitude != null;
  const highConf = (inspection?.detections ?? []).filter((d) => d.confidence >= 0.75);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#005288] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto mt-12 flex flex-col items-center gap-4 text-center">
        <AlertCircle size={32} className="text-red-400" />
        <p className="text-red-400 text-sm">{error}</p>
        <Button onClick={() => navigate(-1)} variant="secondary">Go back</Button>
      </div>
    );
  }

  if (!inspection) return null;

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      {/* Back + header */}
      <div className="flex items-start gap-4">
        <button
          onClick={() => navigate(-1)}
          className="text-gray-500 hover:text-white transition-colors mt-0.5 p-1"
          aria-label="Go back"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <div className="flex items-center gap-3 mb-1">
            <ScanEye size={20} className="text-[#4d9fcd]" />
            <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">Inspection Report</h2>
          </div>
          <p className="text-gray-600 text-xs font-mono">{inspection.inspectionId}</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4">
          <div className="text-2xl font-bold text-white">{inspection.detectionCount ?? inspection.detections.length}</div>
          <div className="text-xs tracking-widest uppercase text-gray-500 mt-1">Total Detections</div>
        </div>
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4">
          <div className="text-2xl font-bold text-red-400">{highConf.length}</div>
          <div className="text-xs tracking-widest uppercase text-gray-500 mt-1">High Confidence</div>
        </div>
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4">
          <div className="text-sm font-bold text-white mt-1 truncate">{inspection.filename}</div>
          <div className="text-xs tracking-widest uppercase text-gray-500 mt-1">Source File</div>
        </div>
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4">
          <div className="text-sm font-bold text-white mt-1">
            {new Date(inspection.createdAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}
          </div>
          <div className="text-xs tracking-widest uppercase text-gray-500 mt-1">Inspection Date</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Annotated image */}
        <div className="flex flex-col gap-2">
          <div className="text-xs font-bold tracking-[0.25em] uppercase text-gray-400">Detection Overlay</div>
          {preview ? (
            <div className="border border-[#222] overflow-hidden bg-[#0a0a0a]">
              <BoundingBoxOverlay src={preview} detections={inspection.detections} className="w-full" />
            </div>
          ) : (
            <div className="border border-[#222] bg-[#0a0a0a] p-8 text-center text-gray-600 text-sm">
              Image not available (stored in S3 — add presigned URL support for retrieval)
            </div>
          )}
        </div>

        {/* Detections + map */}
        <div className="flex flex-col gap-4">
          <Card className="p-5 flex flex-col gap-3">
            <div className="text-xs font-bold tracking-[0.25em] uppercase text-gray-400">Detections</div>
            {inspection.detections.length === 0 ? (
              <p className="text-gray-600 text-sm">No defects detected.</p>
            ) : (
              inspection.detections.map((det, i) => (
                <div key={i} className="flex items-center gap-3 bg-[#0a0a0a] border border-[#1a1a1a] px-3 py-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: confidenceColor(det.confidence) }} />
                  <span className="text-white text-sm flex-1">{classLabel(det.class)}</span>
                  <span className="text-xs font-mono" style={{ color: confidenceColor(det.confidence) }}>
                    {(det.confidence * 100).toFixed(1)}%
                  </span>
                  <span className="text-gray-700 text-xs font-mono hidden sm:block">
                    [{det.bbox.join(', ')}]
                  </span>
                </div>
              ))
            )}
            {!inspection.sagemakerEnabled && (
              <p className="text-gray-700 text-xs border-t border-[#1a1a1a] pt-3">
                Dev mode · mock detections · SageMaker endpoint not yet enabled
              </p>
            )}
          </Card>

          {/* Map (only if GPS coords available) */}
          {hasLocation ? (
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <MapPin size={14} className="text-[#4d9fcd]" />
                <div className="text-xs font-bold tracking-[0.25em] uppercase text-gray-400">Location</div>
              </div>
              <DetectionMap
                latitude={inspection.latitude!}
                longitude={inspection.longitude!}
                detections={inspection.detections}
              />
            </Card>
          ) : (
            <div className="border border-[#1a1a1a] bg-[#0a0a0a] px-4 py-3 flex items-center gap-2 text-gray-600 text-xs">
              <MapPin size={13} />
              No GPS coordinates recorded for this inspection
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
