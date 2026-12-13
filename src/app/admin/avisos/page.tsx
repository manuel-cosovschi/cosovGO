import { getTareasPendientes } from '@/actions/avisos';
import { AvisosClient } from '@/components/admin/avisos/avisos-client';

export const dynamic = 'force-dynamic';

export default async function AvisosPage() {
  const tareas = await getTareasPendientes().catch(() => []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Avisos</h1>
        <p className="text-sm text-stone-500">Cosas que tenés que hacer vos en el sistema.</p>
      </div>
      <AvisosClient tareas={tareas} />
    </div>
  );
}
