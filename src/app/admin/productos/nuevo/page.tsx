import { ProductForm } from '@/components/admin/products/product-form';
import { listAllCategories } from '@/actions/categories';
import { listIngredients } from '@/actions/ingredients';

export default async function NuevoProductoPage() {
  const [categories, ingredients] = await Promise.all([
    listAllCategories(),
    listIngredients(true),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-900">Nuevo producto</h1>
      <ProductForm categories={categories} ingredientOptions={ingredients} />
    </div>
  );
}
