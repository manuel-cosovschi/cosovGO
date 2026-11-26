import { notFound } from 'next/navigation';
import { ProductForm } from '@/components/admin/products/product-form';
import { ProductStockManager } from '@/components/admin/products/product-stock-manager';
import { getProductById } from '@/actions/products';
import { listAllCategories } from '@/actions/categories';
import { getProductRecipe, listIngredients } from '@/actions/ingredients';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditarProductoPage({ params }: Props) {
  const { id } = await params;
  const [product, categories, recipe, ingredients] = await Promise.all([
    getProductById(id),
    listAllCategories(),
    getProductRecipe(id),
    // Todos (también inactivos) para que una receta vieja no pierda ingredientes.
    listIngredients(),
  ]);

  if (!product) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-900">Editar producto</h1>
      <ProductForm
        product={product}
        categories={categories}
        ingredientOptions={ingredients}
        recipe={recipe}
      />

      {/* Stock Management */}
      <ProductStockManager product={product} />
    </div>
  );
}
