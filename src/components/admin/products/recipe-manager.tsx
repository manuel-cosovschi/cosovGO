'use client';

import { formatDecimal, formatPrice, parseDecimal } from '@/lib/utils';
import { useState } from 'react';
import type { Ingredient } from '@/types';
import { Plus, Trash2 } from 'lucide-react';

export interface RecipeRow {
  ingredient_id: string;
  quantity_per_batch: number;
  /** Lo que está escrito en el campo (puede ser "0," a medio tipear). */
  qty_text?: string;
}

interface RecipeEditorProps {
  batchSize: number;
  items: RecipeRow[];
  onBatchSizeChange: (n: number) => void;
  onItemsChange: (rows: RecipeRow[]) => void;
  /** Todos los ingredientes (activos e inactivos, para no romper recetas viejas). */
  ingredients: Ingredient[];
}

/** Costo de un lote completo según el costo actual de cada materia prima. */
export function recipeBatchCost(items: RecipeRow[], ingredients: Ingredient[]): number {
  const byId = new Map(ingredients.map((i) => [i.id, i]));
  return items.reduce(
    (sum, r) => sum + (r.quantity_per_batch || 0) * (byId.get(r.ingredient_id)?.cost_per_unit || 0),
    0
  );
}

/**
 * Receta del producto: qué materia prima lleva y cuánto, por lote (batch).
 * Es controlado: el form del producto guarda todo junto con un solo botón.
 */
export function RecipeEditor({
  batchSize,
  items,
  onBatchSizeChange,
  onItemsChange,
  ingredients,
}: RecipeEditorProps) {
  const byId = new Map(ingredients.map((i) => [i.id, i]));
  const [batchText, setBatchText] = useState(String(batchSize || 1));
  const sorted = [...ingredients].sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const addItem = () => {
    const unused = sorted.find(
      (ing) => ing.is_active && !items.some((it) => it.ingredient_id === ing.id)
    );
    if (unused) onItemsChange([...items, { ingredient_id: unused.id, quantity_per_batch: 0 }]);
  };

  const patch = (index: number, p: Partial<RecipeRow>) =>
    onItemsChange(items.map((it, i) => (i === index ? { ...it, ...p } : it)));

  const remove = (index: number) => onItemsChange(items.filter((_, i) => i !== index));

  const batchCost = recipeBatchCost(items, ingredients);
  const unitCost = batchSize > 0 ? batchCost / batchSize : 0;
  const quedanLibres = sorted.some(
    (ing) => ing.is_active && !items.some((it) => it.ingredient_id === ing.id)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-stone-700">
            Unidades por BATCH
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={batchText}
            onChange={(e) => {
              setBatchText(e.target.value);
              const n = Math.floor(parseDecimal(e.target.value));
              onBatchSizeChange(Number.isFinite(n) && n >= 1 ? n : 1);
            }}
            onBlur={() => setBatchText(String(batchSize || 1))}
            className="w-28 rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-stone-500 focus:outline-none focus:ring-1 focus:ring-stone-500"
          />
        </div>
        <p className="pb-2 text-xs text-stone-400">
          Cuántas unidades salen de una tanda. Ej: si de una tanda salen 24 cookies, poné 24.
          Las cantidades van en la unidad del ingrediente y con coma para decimales (ej: 0,033 kg).
        </p>
      </div>

      {ingredients.length === 0 ? (
        <p className="text-sm text-stone-500">
          Todavía no cargaste materia prima. Agregala en <strong>Ingredientes</strong> y después
          volvé acá a armar la receta.
        </p>
      ) : (
        <>
          {items.length > 0 && (
            <div className="space-y-2">
              <div className="hidden grid-cols-[1fr_7rem_6rem_1.5rem] gap-2 px-1 text-xs text-stone-500 sm:grid">
                <span>Ingrediente</span>
                <span>Cantidad por batch</span>
                <span className="text-right">Costo</span>
                <span />
              </div>
              {items.map((item, index) => {
                const ing = byId.get(item.ingredient_id);
                const lineCost = (item.quantity_per_batch || 0) * (ing?.cost_per_unit || 0);
                return (
                  <div
                    key={index}
                    className="grid grid-cols-[1fr_auto] gap-2 rounded-md border border-stone-200 bg-white p-2 sm:grid-cols-[1fr_7rem_6rem_1.5rem] sm:items-center sm:border-0 sm:p-0"
                  >
                    <select
                      value={item.ingredient_id}
                      onChange={(e) => patch(index, { ingredient_id: e.target.value })}
                      className="col-span-2 rounded-md border border-stone-300 bg-white px-3 py-2 text-sm sm:col-span-1"
                    >
                      {sorted
                        .filter(
                          (o) =>
                            o.id === item.ingredient_id ||
                            (o.is_active && !items.some((it) => it.ingredient_id === o.id))
                        )
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name} ({o.unit}){o.is_active ? '' : ' — inactivo'}
                          </option>
                        ))}
                    </select>
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={item.qty_text ?? formatDecimal(item.quantity_per_batch)}
                        onChange={(e) => {
                          const n = parseDecimal(e.target.value);
                          patch(index, {
                            qty_text: e.target.value,
                            quantity_per_batch: Number.isFinite(n) && n > 0 ? n : 0,
                          });
                        }}
                        placeholder="0,000"
                        className={`w-20 rounded-md border bg-white px-2 py-2 text-sm ${
                          item.qty_text && !Number.isFinite(parseDecimal(item.qty_text))
                            ? 'border-red-400'
                            : 'border-stone-300'
                        }`}
                      />
                      <span className="w-8 text-xs text-stone-500">{ing?.unit}</span>
                    </div>
                    <span className="self-center text-right text-sm text-stone-700">
                      {formatPrice(lineCost)}
                    </span>
                    {ing && ['kg', 'l'].includes(ing.unit) && item.quantity_per_batch >= 50 && (
                      <p className="col-span-2 text-xs text-amber-700 sm:col-span-4">
                        ¿Seguro que son {formatDecimal(item.quantity_per_batch)} {ing.unit}? Si querías
                        gramos, escribilo en {ing.unit} con coma (ej: 1,125 {ing.unit}).
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="justify-self-end text-stone-400 hover:text-red-500"
                      aria-label={`Quitar ${ing?.name ?? 'ingrediente'}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={addItem}
            disabled={!quedanLibres}
            className="inline-flex items-center rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            <Plus className="mr-1 h-3.5 w-3.5" /> Agregar ingrediente
          </button>
        </>
      )}

      {items.length > 0 && (
        <div className="flex flex-wrap justify-between gap-2 border-t border-stone-200 pt-3 text-sm">
          <span className="text-stone-600">
            Costo del batch: <strong className="text-stone-900">{formatPrice(batchCost)}</strong>
          </span>
          <span className="text-stone-600">
            Costo por unidad: <strong className="text-stone-900">{formatPrice(unitCost)}</strong>
          </span>
        </div>
      )}
    </div>
  );
}
