import Link from 'next/link';
import { formatPrice } from '@/lib/utils';
import type { MonthSummary } from '@/types';

/**
 * Facturación del mes con el costo de ventas y las compras al lado.
 * Mismo criterio que Movimientos: pedidos aprobados en adelante, por fecha de
 * entrega; compras = gastos cargados en Movimientos → Gastos.
 */
export function MonthSummaryCards({ month }: { month: MonthSummary }) {
  const pct = (n: number) =>
    month.facturacion > 0 ? `${Math.round((n / month.facturacion) * 100)}% de lo facturado` : undefined;

  const cards = [
    {
      label: 'Facturación total',
      value: month.facturacion,
      sub: `${month.pedidos} pedido${month.pedidos === 1 ? '' : 's'}`,
      color: 'text-stone-900',
    },
    {
      label: 'Costo de ventas',
      value: month.costo_ventas,
      sub: pct(month.costo_ventas),
      color: 'text-amber-700',
    },
    {
      label: 'Compras',
      value: month.compras,
      sub: pct(month.compras),
      color: 'text-red-600',
    },
  ];

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          {month.label}
        </h2>
        <Link href="/admin/movimientos" className="text-sm text-stone-500 hover:text-stone-900">
          Ver detalle
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border border-stone-200 bg-white p-5">
            <p className="text-sm font-medium text-stone-500">{c.label}</p>
            <p className={`mt-1 text-2xl font-bold ${c.color}`}>{formatPrice(c.value)}</p>
            {c.sub && <p className="mt-0.5 text-xs text-stone-400">{c.sub}</p>}
          </div>
        ))}
      </div>
      {month.pedidos_sin_costo > 0 && (
        <p className="text-xs text-stone-400">
          {month.pedidos_sin_costo} pedido{month.pedidos_sin_costo === 1 ? '' : 's'} del mes no
          tiene{month.pedidos_sin_costo === 1 ? '' : 'n'} costo cargado (productos sin receta ni
          costo manual), así que el costo de ventas puede estar por debajo de lo real.
        </p>
      )}
    </section>
  );
}
