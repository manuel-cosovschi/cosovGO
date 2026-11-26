'use server';

import { createServerClient } from '@/lib/supabase/server';
import { CONFIRMED_ORDER_STATUSES } from '@/types';
import type { DashboardStats, MonthSummary, Order } from '@/types';
import { getInventoryValuation } from './inventory';

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

/** Facturación, costo de ventas y compras del mes en curso (hora de Argentina). */
async function getMonthSummary(): Promise<MonthSummary> {
  const supabase = await createServerClient();

  const hoyAR = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(new Date()); // YYYY-MM-DD
  const [y, m] = hoyAR.split('-').map(Number);
  const pad = (n: number) => String(n).padStart(2, '0');
  const from = `${y}-${pad(m)}-01`;
  const to = `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}`;

  const [ordersRes, gastosRes] = await Promise.all([
    supabase
      .from('orders')
      .select('subtotal, production_cost')
      .in('status', CONFIRMED_ORDER_STATUSES)
      .gte('delivery_date', from)
      .lte('delivery_date', to),
    supabase.from('gastos').select('monto').gte('fecha', from).lte('fecha', to),
  ]);

  const orders = ordersRes.data ?? [];
  return {
    label: `${MESES[m - 1]} ${y}`,
    facturacion: orders.reduce((s, o) => s + Number(o.subtotal || 0), 0),
    costo_ventas: orders.reduce((s, o) => s + Number(o.production_cost || 0), 0),
    pedidos_sin_costo: orders.filter((o) => !o.production_cost).length,
    compras: (gastosRes.data ?? []).reduce((s, g) => s + Number(g.monto || 0), 0),
    pedidos: orders.length,
  };
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createServerClient();
  const today = new Date().toISOString().split('T')[0];
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [todayRes, weekRes, pendingRes, productionRes, readyRes, recentRes, valuation, month] = await Promise.all([
    supabase.from('orders').select('id', { count: 'exact', head: true }).gte('created_at', today),
    supabase.from('orders').select('id', { count: 'exact', head: true }).gte('created_at', weekAgo),
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'received'),
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'in_production'),
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'ready'),
    supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(5),
    getInventoryValuation(),
    getMonthSummary(),
  ]);

  return {
    orders_today: todayRes.count || 0,
    orders_this_week: weekRes.count || 0,
    pending_review: pendingRes.count || 0,
    in_production: productionRes.count || 0,
    ready_for_delivery: readyRes.count || 0,
    recent_orders: (recentRes.data as Order[]) || [],
    valuation,
    month,
  };
}
