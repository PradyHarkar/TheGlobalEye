import { useEffect, useRef } from 'react';
import type { Detection } from '../lib/sagemaker/client';
import { classLabel, confidenceColor } from '../lib/sagemaker/client';

interface Props {
  latitude: number;
  longitude: number;
  detections: Detection[];
  className?: string;
}

/**
 * Embeds an OpenStreetMap tile via iframe (no API key required).
 * Renders detection summary pins below the map using absolute overlay.
 */
export function DetectionMap({ latitude, longitude, detections, className }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // OpenStreetMap embed URL — shows a marker at the inspection location
  const osmUrl =
    `https://www.openstreetmap.org/export/embed.html?bbox=` +
    `${longitude - 0.003},${latitude - 0.003},${longitude + 0.003},${latitude + 0.003}` +
    `&layer=mapnik&marker=${latitude},${longitude}`;

  return (
    <div className={`flex flex-col gap-3 ${className ?? ''}`}>
      <div className="relative w-full overflow-hidden border border-[#222]" style={{ height: 280 }}>
        <iframe
          ref={iframeRef}
          src={osmUrl}
          title="Inspection location map"
          width="100%"
          height="100%"
          style={{ border: 0, filter: 'invert(0.9) hue-rotate(180deg)' }}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
        {/* Coordinate badge */}
        <div className="absolute bottom-2 left-2 bg-black/80 text-gray-300 text-[10px] px-2 py-1 font-mono tracking-wide">
          {latitude.toFixed(6)}, {longitude.toFixed(6)}
        </div>
      </div>

      {/* Detection summary chips */}
      {detections.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {detections.map((det, i) => (
            <div
              key={i}
              className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium"
              style={{ border: `1px solid ${confidenceColor(det.confidence)}` }}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: confidenceColor(det.confidence) }}
              />
              <span className="text-white">{classLabel(det.class)}</span>
              <span className="text-gray-500">{(det.confidence * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
