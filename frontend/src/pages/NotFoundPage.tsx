import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { Button } from '../components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center px-4 text-center">
      <div className="mb-6">
        <Eye size={32} className="text-[#005288]" />
      </div>
      <div className="text-[#005288] text-6xl font-bold tracking-widest mb-2">404</div>
      <h1 className="text-white text-xl font-bold tracking-[0.3em] uppercase mb-2">Signal Lost</h1>
      <p className="text-gray-500 text-sm mb-8 max-w-xs">
        The coordinates you entered do not exist in this system. Verify the target and try again.
      </p>
      <Link to="/">
        <Button>Return to Base</Button>
      </Link>
    </div>
  );
}
