import { Link } from 'react-router-dom';

export function DemoBanner() {
  return (
    <div className="no-print mb-6 flex flex-wrap items-center gap-3 rounded-card border border-primary/30 bg-soft px-4 py-3 text-sm">
      <span className="flex-1"><strong className="font-semibold">Demo</strong> with a sample family's books. Change anything; it stays in this browser only.</span>
      <Link to="/" className="font-medium underline underline-offset-4">Open my library</Link>
    </div>
  );
}
