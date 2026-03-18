import { useState, useRef } from 'react';
import { Upload, File } from 'lucide-react';
import { Card } from '../../components/ui/Card';

type UploadStatus = 'Processed' | 'Processing' | 'Failed';

interface UploadRecord {
  id: string;
  filename: string;
  size: string;
  dateUploaded: string;
  status: UploadStatus;
}

const history: UploadRecord[] = [
  { id: '1', filename: 'sentinel2_ndvi_zone7.tif', size: '84.2 MB', dateUploaded: '2026-03-17 09:42', status: 'Processed' },
  { id: '2', filename: 'ground_sensors_march.csv', size: '1.4 MB', dateUploaded: '2026-03-16 14:05', status: 'Processed' },
  { id: '3', filename: 'urban_boundary_update.kml', size: '320 KB', dateUploaded: '2026-03-18 08:30', status: 'Processing' },
];

const statusStyles: Record<UploadStatus, string> = {
  Processed: 'bg-emerald-900/30 text-emerald-400 border border-emerald-700/40',
  Processing: 'bg-amber-900/30 text-amber-300 border border-amber-700/40',
  Failed: 'bg-red-900/30 text-red-400 border border-red-700/40',
};

const acceptedFormats = ['GeoTIFF', 'CSV', 'JSON', 'KML', 'Shapefile', 'Excel'];

export default function UploadDataPage() {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    setDragging(true);
  }
  function handleDragLeave() {
    setDragging(false);
  }
  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    // placeholder — no actual upload logic
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      <div>
        <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">Upload Data</h2>
        <p className="text-gray-500 text-sm mt-1">Add local files for analysis — processed asynchronously</p>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={[
          'flex flex-col items-center justify-center gap-4 p-12 border-2 border-dashed cursor-pointer transition-colors',
          dragging
            ? 'border-[#4d9fcd] bg-[#005288]/10'
            : 'border-[#005288]/50 bg-black hover:border-[#005288] hover:bg-[#005288]/5',
        ].join(' ')}
      >
        <input ref={inputRef} type="file" multiple className="sr-only" />
        <Upload size={36} className="text-[#005288]" />
        <div className="text-center">
          <p className="text-white text-sm font-semibold mb-1">Drag and drop files here</p>
          <p className="text-gray-500 text-xs">or click to browse</p>
        </div>
        <div className="flex flex-wrap gap-2 justify-center mt-2">
          {acceptedFormats.map((fmt) => (
            <span
              key={fmt}
              className="text-xs px-2 py-0.5 border border-[#222] text-gray-500 tracking-wide"
            >
              {fmt}
            </span>
          ))}
        </div>
      </div>

      {/* Upload history */}
      <Card
        header={
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Upload History</span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">File</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Size</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Uploaded</th>
                <th className="px-5 py-3 text-left text-gray-600 font-semibold tracking-widest uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#111]">
              {history.map((row) => (
                <tr key={row.id} className="hover:bg-[#0a0a0a] transition-colors">
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-2 text-gray-300">
                      <File size={13} className="text-gray-600 shrink-0" />
                      <span className="font-mono">{row.filename}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500">{row.size}</td>
                  <td className="px-5 py-3 text-gray-500 font-mono">{row.dateUploaded}</td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 font-bold tracking-widest uppercase ${statusStyles[row.status]}`}>
                      {row.status}
                    </span>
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
