import Link from 'next/link';
import { getDashboardStats } from '@/actions/dashboard';
import { getTareasPendientes } from '@/actions/avisos';
import { Bell } from 'lucide-react';
import { StatsCards } from '@/components/admin/dashboard/stats-cards';
import { MonthSummaryCards } from '@/components/admin/dashboard/month-summary';
import { SheetToolsCard } from '@/components/admin/dashboard/sheet-tools-card';
import { OrderStatusBadge } from '@/components/admin/orders/order-status-badge';
import { formatDate } from '@/lib/utils';
import type { OrderStatus } from '@/types';

export default async function AdminDashboardPage() {
  const [stats, tareas] = await Promise.all([
    getDashboardStats(),
    getTareasPendientes().catch(() => []),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Dashboard</h1>
        <p className="text-sm text-stone-500">Resumen operativo de COSOV.</p>
      </div>

      {tareas.length > 0 && (
        <Link
          href="/admin/avisos"
          className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100"
        >
          <Bell className="h-4 w-4 shrink-0" />
          <span>
            Tenés <strong>{tareas.length}</strong> cosa{tareas.length === 1 ? '' : 's'} para revisar en Avisos.
          </span>
          <span className="ml-auto font-medium">Ver →</span>
        </Link>
      )}

      {stats.month && <MonthSummaryCards month={stats.month} />}

      <StatsCards stats={stats} />

      <SheetToolsCard />

      {/* Recent orders */}
      <div className="rounded-lg border border-stone-200 bg-white">
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <h2 className="font-semibold text-stone-900">Últimos pedidos</h2>
          <Link href="/admin/pedidos" className="text-sm text-stone-500 hover:text-stone-900">
            Ver todos
          </Link>
        </div>
        <div className="divide-y divide-stone-200">
          {stats.recent_orders.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-stone-500">
              No hay pedidos todavía.
            </p>
          ) : (
            stats.recent_orders.map((order) => (
              <Link
                key={order.id}
                href={`/admin/pedidos/${order.id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-stone-50 transition-colors"
              >
                <div>
                  <p className="font-medium text-stone-900">
                    #{order.order_number} — {order.contact_name || order.business_name}
                  </p>
                  <p className="text-sm text-stone-500">
                    {formatDate(order.delivery_date)}
                  </p>
                </div>
                <OrderStatusBadge status={order.status as OrderStatus} />
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
