'use server';

import { createServerClient } from '@/lib/supabase/server';
import { getDeletedProductIds } from './products';

export interface TareaPendiente {
  id: string;
  tipo: 'receta' | 'pedido' | 'sin_costo';
  titulo: string;
  detalle: string;
  href: string;
}

/**
 * Tareas que el sistema detecta solo. Desaparecen cuando se corrigen.
 */
export async function getTareasPendientes(): Promise<TareaPendiente[]> {
  const supabase = await createServerClient();

  const desde = new Date();
  desde.setDate(desde.getDate() - 120);

  const [recetasRes, pedidosRes, productosRes, eliminados] = await Promise.all([
    supabase
      .from('recipe_items')
      .select('product_id, quantity_per_batch, product:products(name), ingredient:ingredients(name, unit)'),
    supabase
      .from('orders')
      .select('id, order_number, business_name, contact_name, subtotal, production_cost, status')
      .neq('status', 'cancelled')
      .gte('created_at', desde.toISOString())
      .not('production_cost', 'is', null),
    supabase.from('products').select('id, name, cost_override, is_active').eq('is_active', true),
    getDeletedProductIds(),
  ]);
  const ocultos = new Set(eliminados);

  const tareas: TareaPendiente[] = [];

  // 1) Recetas con cantidades sospechosas (ej: 990 kg en vez de 0,99 kg)
  type RecetaRow = {
    product_id: string;
    quantity_per_batch: number;
    product: { name: string } | { name: string }[] | null;
    ingredient: { name: string; unit: string } | { name: string; unit: string }[] | null;
  };
  const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);
  const porProducto = new Map<string, { nombre: string; lineas: string[] }>();
  for (const r of (recetasRes.data as RecetaRow[] | null) ?? []) {
    const ing = one(r.ingredient);
    const prod = one(r.product);
    if (ocultos.has(r.product_id)) continue;
    if (!ing || !['kg', 'l'].includes(ing.unit) || Number(r.quantity_per_batch) < 50) continue;
    const entry = porProducto.get(r.product_id) ?? { nombre: prod?.name ?? 'Producto', lineas: [] };
    entry.lineas.push(`${String(Number(r.quantity_per_batch)).replace('.', ',')} ${ing.unit} de ${ing.name}`);
    porProducto.set(r.product_id, entry);
  }
  for (const [id, { nombre, lineas }] of porProducto) {
    tareas.push({
      id: `receta-${id}`,
      tipo: 'receta',
      titulo: `Revisá la receta de ${nombre}`,
      detalle: `Tiene ${lineas.join(', ')}. ¿Seguro? Si eran gramos, escribilo en la unidad del ingrediente con coma (ej: 0,99 kg).`,
      href: `/admin/productos/${id}#receta`,
    });
  }

  // 2) Pedidos con costo mayor a lo cobrado (seguro quedó con una receta mal)
  for (const o of pedidosRes.data ?? []) {
    const subtotal = Number(o.subtotal) || 0;
    const costo = Number(o.production_cost) || 0;
    if (subtotal > 0 && costo > subtotal) {
      tareas.push({
        id: `pedido-${o.id}`,
        tipo: 'pedido',
        titulo: `Recalculá el costo del pedido #${o.order_number} (${o.business_name || o.contact_name})`,
        detalle: `Figura con más costo que lo cobrado. Corregí la receta si hace falta y después abrí el pedido, editá los productos y guardá sin cambiar nada.`,
        href: `/admin/pedidos/${o.id}`,
      });
    }
  }

  // 3) Productos activos sin costo (sin receta ni costo manual)
  const conReceta = new Set(((recetasRes.data as RecetaRow[] | null) ?? []).map((r) => r.product_id));
  const sinCosto = (productosRes.data ?? []).filter(
    (p) => !conReceta.has(p.id) && !(Number(p.cost_override) > 0)
  );
  if (sinCosto.length > 0) {
    const nombres = sinCosto.slice(0, 6).map((p) => p.name).join(', ');
    tareas.push({
      id: 'sin-costo',
      tipo: 'sin_costo',
      titulo: `${sinCosto.length} producto${sinCosto.length === 1 ? '' : 's'} activo${sinCosto.length === 1 ? '' : 's'} sin costo`,
      detalle: `${nombres}${sinCosto.length > 6 ? '…' : ''}. Cargales la receta (o un costo manual) para que el costo de ventas sea real.`,
      href: sinCosto.length === 1 ? `/admin/productos/${sinCosto[0].id}#receta` : '/admin/productos',
    });
  }

  return tareas;
}

export async function contarTareasPendientes(): Promise<number> {
  try {
    return (await getTareasPendientes()).length;
  } catch {
    return 0;
  }
}
