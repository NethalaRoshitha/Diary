
import { MemoryCalendar } from '@/components/MemoryCalendar';

export default function Home() {
  return (
    <main className="min-h-screen">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background" />
      <div className="absolute inset-0 -z-10 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#CC7AA8 0.5px, transparent 0.5px)', backgroundSize: '24px 24px' }} />
      <MemoryCalendar />
    </main>
  );
}
