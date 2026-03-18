import { Satellite, Database, Globe, Wifi, HardDrive, Link2 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

interface DataSource {
  id: string;
  icon: React.ReactNode;
  name: string;
  description: string;
  status: 'Available' | 'Connect' | 'Configure' | 'Active';
}

const sources: DataSource[] = [
  {
    id: 'sentinel2',
    icon: <Satellite size={22} />,
    name: 'Sentinel-2 (ESA Copernicus)',
    description: 'High-resolution multispectral imagery updated every 5 days worldwide.',
    status: 'Available',
  },
  {
    id: 'fabric',
    icon: <Database size={22} />,
    name: 'Microsoft Fabric',
    description: 'Unified analytics platform for large-scale geospatial data warehousing.',
    status: 'Connect',
  },
  {
    id: 'planet',
    icon: <Globe size={22} />,
    name: 'Planet Labs',
    description: 'Daily planet-scale imagery at 3–5 m resolution via PlanetScope API.',
    status: 'Connect',
  },
  {
    id: 'iot',
    icon: <Wifi size={22} />,
    name: 'IoT Ground Sensors',
    description: 'Real-time telemetry from deployed environmental sensor networks.',
    status: 'Configure',
  },
  {
    id: 'local',
    icon: <HardDrive size={22} />,
    name: 'Local File Upload',
    description: 'Manual upload of GeoTIFF, CSV, KML and Shapefile datasets.',
    status: 'Active',
  },
  {
    id: 'api',
    icon: <Link2 size={22} />,
    name: 'Custom API Feed',
    description: 'Connect any REST or WebSocket data stream via authenticated endpoint.',
    status: 'Connect',
  },
];

const statusStyles: Record<DataSource['status'], string> = {
  Available: 'bg-[#005288]/20 text-[#4d9fcd] border border-[#005288]/40',
  Connect: 'bg-[#1a1a1a] text-gray-400 border border-[#333]',
  Configure: 'bg-amber-900/30 text-amber-300 border border-amber-700/40',
  Active: 'bg-emerald-900/30 text-emerald-400 border border-emerald-700/40',
};

const iconBg: Record<DataSource['status'], string> = {
  Available: 'bg-[#005288]/20 text-[#4d9fcd]',
  Connect: 'bg-[#1a1a1a] text-gray-500',
  Configure: 'bg-amber-900/20 text-amber-400',
  Active: 'bg-emerald-900/20 text-emerald-400',
};

export default function DataSourcesPage() {
  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      <div>
        <h2 className="text-white text-lg font-bold tracking-[0.2em] uppercase">Data Sources</h2>
        <p className="text-gray-500 text-sm mt-1">Configure and manage satellite feeds, APIs and local datasets</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sources.map((src) => (
          <Card key={src.id} className="p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between">
              <div className={`w-10 h-10 flex items-center justify-center ${iconBg[src.status]}`}>
                {src.icon}
              </div>
              <span className={`text-xs font-bold tracking-widest uppercase px-2 py-0.5 ${statusStyles[src.status]}`}>
                {src.status}
              </span>
            </div>
            <div>
              <h3 className="text-white text-sm font-semibold mb-1">{src.name}</h3>
              <p className="text-gray-500 text-xs leading-relaxed">{src.description}</p>
            </div>
            <div className="mt-auto pt-2 border-t border-[#1a1a1a]">
              <Button variant="secondary" size="sm" className="w-full">
                Configure
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
