const API_URL = import.meta.env.VITE_API_URL as string;

export interface Detection {
  class: string;
  confidence: number;
  /** [x1, y1, x2, y2] pixel coordinates */
  bbox: [number, number, number, number];
}

export interface AnalyzeResponse {
  inspectionId?: string;
  detectionId?: string;
  detections: Detection[];
  sagemakerEnabled: boolean;
  createdAt: string;
  testMode?: boolean;
}

export interface InspectionRecord {
  inspectionId: string;
  orgId: string;
  userId: string;
  filename: string;
  imageKey?: string;
  detections: Detection[];
  detectionCount: number;
  latitude?: number;
  longitude?: number;
  sagemakerEnabled: boolean;
  createdAt: string;
}

/** Convert a File to base64 string */
export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Strip the data:image/...;base64, prefix
      resolve(result.split(',')[1] ?? result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/** Submit an image for SageMaker detection analysis */
export async function analyzeImage(params: {
  file: File;
  userId: string;
  orgId: string;
  testMode?: boolean;
  latitude?: number;
  longitude?: number;
  idToken: string;
}): Promise<AnalyzeResponse> {
  const { file, userId, orgId, testMode = false, latitude, longitude, idToken } = params;
  const image = await fileToBase64(file);
  const endpoint = testMode ? '/test-detection' : '/analyze-footage';

  const response = await fetch(`${API_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: idToken,
    },
    body: JSON.stringify({
      image,
      userId,
      orgId,
      testMode,
      filename: file.name,
      latitude,
      longitude,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error((err as { message?: string }).message ?? 'Analysis failed');
  }

  return response.json() as Promise<AnalyzeResponse>;
}

/** Fetch inspection list for an org */
export async function listInspections(orgId: string, idToken: string): Promise<InspectionRecord[]> {
  const response = await fetch(`${API_URL}/inspections?orgId=${encodeURIComponent(orgId)}`, {
    headers: { Authorization: idToken },
  });
  if (!response.ok) throw new Error('Failed to fetch inspections');
  const data = await response.json() as { items: InspectionRecord[] };
  return data.items;
}

/** Fetch a single inspection by ID */
export async function getInspection(
  inspectionId: string,
  orgId: string,
  idToken: string
): Promise<InspectionRecord> {
  const response = await fetch(
    `${API_URL}/inspections/${encodeURIComponent(inspectionId)}?orgId=${encodeURIComponent(orgId)}`,
    { headers: { Authorization: idToken } }
  );
  if (!response.ok) throw new Error('Inspection not found');
  return response.json() as Promise<InspectionRecord>;
}

/** Confidence colour for bounding boxes */
export function confidenceColor(confidence: number): string {
  if (confidence >= 0.75) return '#ef4444'; // red — high
  if (confidence >= 0.5) return '#f59e0b';  // amber — medium
  return '#6b7280';                          // gray — low
}

/** Human-readable class label */
export function classLabel(cls: string): string {
  return cls.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
