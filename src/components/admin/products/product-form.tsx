'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ImageUpload } from './image-upload';
import { productSchema, type ProductFormValues } from '@/lib/validations/product';
import { createProduct, updateProduct } from '@/actions/products';
import { saveProductRecipe } from '@/actions/ingredients';
import { RecipeEditor, recipeBatchCost, type RecipeRow } from './recipe-manager';
import { formatPrice, parseDecimal } from '@/lib/utils';
import type { Product, Category, Ingredient, RecipeItem } from '@/types';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface ProductFormProps {
  product?: Product;
  categories: Category[];
  /** Materia prima disponible para armar la receta. */
  ingredientOptions?: Ingredient[];
  recipe?: RecipeItem[];
}

export function ProductForm({
  product,
  categories,
  ingredientOptions = [],
  recipe = [],
}: ProductFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = !!product;

  const [batchSize, setBatchSize] = useState<number>(product?.batch_size || 1);
  const [recipeRows, setRecipeRows] = useState<RecipeRow[]>(
    recipe.map((r) => ({ ingredient_id: r.ingredient_id, quantity_per_batch: r.quantity_per_batch }))
  );
  const [recipeDirty, setRecipeDirty] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: product
      ? {
          name: product.name,
          category_id: product.category_id,
          short_description: product.short_description || '',
          long_description: product.long_description || '',
          ingredients: product.ingredients || '',
          price: product.price,
          cost_override: product.cost_override,
          image_url: product.image_url,
          sale_unit: product.sale_unit,
          min_quantity: product.min_quantity,
          sale_multiple: product.sale_multiple ?? 1,
          price_minorista: product.price_minorista,
          visible_mayorista: product.visible_mayorista ?? true,
          visible_minorista: product.visible_minorista ?? true,
          min_quantity_minorista: product.min_quantity_minorista ?? 1,
          sale_multiple_minorista: product.sale_multiple_minorista ?? 1,
          min_advance_hours: product.min_advance_hours,
          is_active: product.is_active,
        }
      : {
          sale_unit: 'unidad',
          min_quantity: 1,
          sale_multiple: 1,
          visible_mayorista: true,
          visible_minorista: true,
          min_quantity_minorista: 1,
          sale_multiple_minorista: 1,
          is_active: true,
        },
  });

  const imageUrl = watch('image_url');
  const manualCost = watch('cost_override');

  const recipeUnitCost = recipeBatchCost(recipeRows, ingredientOptions) / (batchSize || 1);
  const tieneReceta = recipeUnitCost > 0;

  const onSubmit = async (data: ProductFormValues) => {
    const ingName = (id: string) => ingredientOptions.find((i) => i.id === id)?.name ?? 'un ingrediente';
    const malEscrito = recipeRows.find((r) => r.qty_text && !Number.isFinite(parseDecimal(r.qty_text)));
    if (malEscrito) {
      toast.error(`Revisá la cantidad de ${ingName(malEscrito.ingredient_id)}: usá solo números y coma (ej: 0,033).`);
      return;
    }
    const muyChico = recipeRows.find((r) => r.quantity_per_batch > 0 && r.quantity_per_batch < 0.001);
    if (muyChico) {
      toast.error(`La cantidad de ${ingName(muyChico.ingredient_id)} es muy chica: se guardan hasta 3 decimales.`);
      return;
    }
    setIsSubmitting(true);
    try {
      const cleanData = { ...data, category_id: data.category_id ?? undefined, image_url: data.image_url ?? undefined };
      const result = isEditing
        ? await updateProduct(product.id, cleanData)
        : await createProduct(cleanData);

      if (result.success) {
        const productId = isEditing ? product.id : result.product?.id;
        if (productId && (recipeDirty || (!isEditing && recipeRows.length > 0))) {
          const r = await saveProductRecipe(
            productId,
            batchSize,
            recipeRows
              .filter((i) => i.quantity_per_batch > 0)
              .map((i) => ({ ingredient_id: i.ingredient_id, quantity_per_batch: i.quantity_per_batch }))
          );
          if (!r.success) {
            toast.error(r.error || 'El producto se guardó, pero la receta no.');
            return;
          }
        }
        toast.success(isEditing ? 'Producto actualizado' : 'Producto creado');
        router.push('/admin/productos');
        router.refresh();
      } else {
        toast.error(result.error || 'Error al guardar');
      }
    } catch {
      toast.error('Error al guardar el producto');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="name">Nombre *</Label>
          <Input id="name" {...register('name')} />
          {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
        </div>

        <div className="space-y-2">
          <Label>Categoría</Label>
          <Select
            defaultValue={product?.category_id || undefined}
            onValueChange={(v) => setValue('category_id', v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Sin categoría" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="price">Precio de venta *</Label>
          <Input
            id="price"
            type="number"
            step="0.01"
            {...register('price', { valueAsNumber: true })}
          />
          {errors.price && <p className="text-sm text-red-600">{errors.price.message}</p>}
        </div>

        {/* Costo de producto: receta (se actualiza sola) o costo manual */}
        <div id="receta" className="sm:col-span-2 rounded-lg border border-stone-200 bg-stone-50 p-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">Costo de producto</h3>
              <p className="text-xs text-stone-500">
                Cargá la receta y el costo se calcula solo. Cada vez que actualizás el precio de
                una materia prima en Ingredientes, el costo de este producto se actualiza.
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-stone-500">Costo por unidad</p>
              <p className="text-lg font-bold text-stone-900">
                {tieneReceta
                  ? formatPrice(recipeUnitCost)
                  : manualCost != null && !Number.isNaN(manualCost) && manualCost > 0
                    ? formatPrice(manualCost)
                    : '—'}
              </p>
              <p className="text-xs text-stone-400">
                {tieneReceta ? 'según receta' : manualCost ? 'manual' : 'sin cargar'}
              </p>
            </div>
          </div>

          <RecipeEditor
            batchSize={batchSize}
            items={recipeRows}
            onBatchSizeChange={(n) => {
              setBatchSize(n);
              setRecipeDirty(true);
            }}
            onItemsChange={(rows) => {
              setRecipeRows(rows);
              setRecipeDirty(true);
            }}
            ingredients={ingredientOptions}
          />

          <div className="space-y-2 border-t border-stone-200 pt-4">
            <Label htmlFor="cost_override">Costo manual por unidad (opcional)</Label>
            <Input
              id="cost_override"
              type="number"
              step="0.01"
              placeholder="Ej: 800"
              className="max-w-[12rem] bg-white"
              {...register('cost_override', { valueAsNumber: true })}
            />
            <p className="text-xs text-stone-400">
              {tieneReceta
                ? 'Como tiene receta, se usa el costo de la receta y este número se ignora.'
                : 'Solo para productos sin receta. Si cargás la receta, se usa la receta.'}
            </p>
            {errors.cost_override && (
              <p className="text-sm text-red-600">{errors.cost_override.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sale_unit">Unidad de venta</Label>
          <Input id="sale_unit" {...register('sale_unit')} placeholder="unidad, docena, kg..." />
        </div>

        <div className="space-y-2">
          <Label htmlFor="min_quantity">Cantidad mínima</Label>
          <Input
            id="min_quantity"
            type="number"
            {...register('min_quantity', { valueAsNumber: true })}
          />
          <p className="text-xs text-stone-400">
            Lo menos que puede pedir un cliente.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sale_multiple">Se vende de a (múltiplo)</Label>
          <Input
            id="sale_multiple"
            type="number"
            min={1}
            {...register('sale_multiple', { valueAsNumber: true })}
          />
          <p className="text-xs text-stone-400">
            Ej: brownies que salen de a 12 → poné 12. Si no aplica, dejá 1.
          </p>
          {errors.sale_multiple && (
            <p className="text-sm text-red-600">{errors.sale_multiple.message}</p>
          )}
        </div>

        {/* Canal minorista */}
        <div className="sm:col-span-2 rounded-lg border border-stone-200 bg-stone-50 p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              Venta a particulares
            </h3>
            <p className="text-xs text-stone-500">
              La tienda para particulares está en <code>/tienda</code>. Los
              precios de arriba son los de cafeterías.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="price_minorista">Precio para particulares</Label>
              <Input
                id="price_minorista"
                type="number"
                step="0.01"
                placeholder="Ej: 1500"
                {...register('price_minorista', { valueAsNumber: true })}
              />
              <p className="text-xs text-stone-400">
                Si lo dejás vacío, este producto no aparece en la tienda.
              </p>
              {errors.price_minorista && (
                <p className="text-sm text-red-600">
                  {errors.price_minorista.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="min_quantity_minorista">
                Mínimo para particulares
              </Label>
              <Input
                id="min_quantity_minorista"
                type="number"
                min={1}
                {...register('min_quantity_minorista', { valueAsNumber: true })}
              />
              <p className="text-xs text-stone-400">
                Un particular suele comprar de a 1. Subilo solo si hace falta.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-stone-600">
              Mostrar este producto en:
            </p>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-stone-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-stone-300"
                  {...register('visible_mayorista')}
                />
                Catálogo de cafeterías
              </label>
              <label className="flex items-center gap-2 text-sm text-stone-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-stone-300"
                  {...register('visible_minorista')}
                />
                Tienda de particulares
              </label>
            </div>
          </div>
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="short_description">Descripción corta</Label>
          <Input id="short_description" {...register('short_description')} />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="long_description">Descripción larga</Label>
          <Textarea id="long_description" {...register('long_description')} />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="ingredients">Ingredientes</Label>
          <Textarea
            id="ingredients"
            {...register('ingredients')}
            placeholder="Harina, manteca, azúcar..."
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label>Foto principal</Label>
          <ImageUpload
            value={imageUrl || null}
            onChange={(url) => setValue('image_url', url)}
          />
        </div>

        <div className="flex items-center gap-2 sm:col-span-2">
          <input
            type="checkbox"
            id="is_active"
            className="h-4 w-4 rounded border-stone-300"
            {...register('is_active')}
          />
          <Label htmlFor="is_active" className="font-normal">
            Producto activo (visible en catálogo)
          </Label>
        </div>
        <p className="-mt-2 text-xs text-stone-500 sm:col-span-2">
          Si lo dejás inactivo, los clientes no lo ven, pero vos igual podés usarlo al cargar un
          pedido a mano (Pedidos → Cargar pedido a mano). Ideal para productos personalizados de un cliente.
        </p>
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isEditing ? 'Guardar cambios' : 'Crear producto'}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
