import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button, Card, ImageUploader, Input, Select, Textarea } from '@/components/ui';
import type { ProductStatus } from '@/types/enums';
import type { ProductVariant } from '@/types/entities';
import { FALLBACK_PRODUCT_IMAGE } from '@/services/mock-db';

const productSchema = z.object({
  name: z.string().min(3, 'Product name is required.'),
  slug: z.string().min(3, 'Slug is required.'),
  shortDescription: z.string().min(8, 'Short description is required.'),
  description: z.string().min(15, 'Full description is required.'),
  categoryId: z.string().min(1, 'Select a category.'),
  brandId: z.string().min(1, 'Select a brand.'),
  basePrice: z.coerce.number().min(1, 'Price must be positive.'),
  compareAtPrice: z.coerce.number().optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']),
});

type ProductFormValues = z.infer<typeof productSchema>;

export default function AdminProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  usePageMeta(isEdit ? 'Edit Product' : 'Add Product');

  const navigate = useNavigate();
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [images, setImages] = useState<string[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([
    {
      id: `var-new-1`,
      productId: id ?? 'new',
      sku: `AUR-NEW-${Math.floor(100 + Math.random() * 899)}`,
      name: 'Standard',
      attributes: { Edition: 'Standard' },
      price: 4990,
      stockQuantity: 10,
      lowStockThreshold: 4,
      isActive: true,
    },
  ]);

  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: adminApi.listCategories,
  });

  const { data: brands = [] } = useQuery({
    queryKey: ['admin', 'brands'],
    queryFn: adminApi.listBrands,
  });

  const { data: existingProduct } = useQuery({
    queryKey: ['admin', 'product', id],
    queryFn: () => adminApi.getProductById(id!),
    enabled: isEdit,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      status: 'ACTIVE',
      basePrice: 4990,
    },
  });

  useEffect(() => {
    if (existingProduct) {
      reset({
        name: existingProduct.name,
        slug: existingProduct.slug,
        shortDescription: existingProduct.shortDescription,
        description: existingProduct.description,
        categoryId: existingProduct.categoryId,
        brandId: existingProduct.brandId,
        basePrice: existingProduct.basePrice,
        compareAtPrice: existingProduct.compareAtPrice,
        status: existingProduct.status,
      });
      setImages(existingProduct.images.map((i) => i.url));
      setVariants(existingProduct.variants);
    }
  }, [existingProduct, reset]);

  const saveMutation = useMutation({
    mutationFn: adminApi.upsertProduct,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminProducts() });
      qc.invalidateQueries({ queryKey: ['products'] });
      pushToast({
        type: 'success',
        title: isEdit ? 'Product updated' : 'Product created',
      });
      navigate('/admin/products');
    },
  });

  const onSubmit = (values: ProductFormValues) => {
    const cat = categories.find((c) => c.id === values.categoryId);
    const brd = brands.find((b) => b.id === values.brandId);
    const finalImages = images.length > 0 ? images : [FALLBACK_PRODUCT_IMAGE];

    saveMutation.mutate({
      id,
      slug: values.slug,
      name: values.name,
      shortDescription: values.shortDescription,
      description: values.description,
      categoryId: values.categoryId,
      categoryName: cat?.name ?? 'General',
      categorySlug: cat?.slug ?? 'general',
      brandId: values.brandId,
      brandName: brd?.name ?? 'Aurelia Atelier',
      basePrice: values.basePrice,
      compareAtPrice: values.compareAtPrice || undefined,
      currency: 'INR',
      status: values.status as ProductStatus,
      tags: ['new-arrival'],
      images: finalImages.map((url, idx) => ({
        id: `img-${idx}`,
        url,
        alt: values.name,
        isPrimary: idx === 0,
      })),
      variants: variants.map((v) => ({ ...v, price: v.price || values.basePrice })),
      specifications: existingProduct?.specifications ?? { Provenance: 'Aurelia Studio' },
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">{isEdit ? 'Edit Product' : 'Add Product'}</h1>
        <Button variant="outline" onClick={() => navigate('/admin/products')}>
          Cancel
        </Button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-ink">General Information</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Product Name" error={errors.name?.message} {...register('name')} />
            <Input label="URL Slug" error={errors.slug?.message} {...register('slug')} />
          </div>
          <Input
            label="Short Description"
            error={errors.shortDescription?.message}
            {...register('shortDescription')}
          />
          <Textarea
            label="Detailed Description"
            error={errors.description?.message}
            {...register('description')}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              label="Category"
              placeholder="Select category"
              options={categories.map((c) => ({ label: c.name, value: c.id }))}
              error={errors.categoryId?.message}
              {...register('categoryId')}
            />
            <Select
              label="Brand"
              placeholder="Select brand"
              options={brands.map((b) => ({ label: b.name, value: b.id }))}
              error={errors.brandId?.message}
              {...register('brandId')}
            />
            <Select
              label="Status"
              options={[
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Draft', value: 'DRAFT' },
                { label: 'Archived', value: 'ARCHIVED' },
              ]}
              {...register('status')}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Base Price (INR)"
              type="number"
              error={errors.basePrice?.message}
              {...register('basePrice')}
            />
            <Input label="Compare At Price (MRP)" type="number" {...register('compareAtPrice')} />
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-ink">Product Media</h2>
          <ImageUploader images={images} onChange={setImages} />
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Variants, SKUs &amp; Inventory</h2>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() =>
                setVariants((prev) => [
                  ...prev,
                  {
                    id: `var-${Date.now()}`,
                    productId: id ?? 'new',
                    sku: `AUR-SKU-${Math.floor(100 + Math.random() * 899)}`,
                    name: 'New Variant',
                    attributes: {},
                    price: 4990,
                    stockQuantity: 10,
                    lowStockThreshold: 4,
                    isActive: true,
                  },
                ])
              }
            >
              Add Variant
            </Button>
          </div>

          <div className="space-y-3">
            {variants.map((variant, idx) => (
              <div
                key={variant.id}
                className="grid grid-cols-1 gap-3 rounded-lg border border-border p-3 sm:grid-cols-4"
              >
                <Input
                  label="Variant Name"
                  value={variant.name}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((v, i) => (i === idx ? { ...v, name: e.target.value } : v))
                    )
                  }
                />
                <Input
                  label="SKU"
                  value={variant.sku}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((v, i) => (i === idx ? { ...v, sku: e.target.value } : v))
                    )
                  }
                />
                <Input
                  label="Price (₹)"
                  type="number"
                  value={variant.price}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((v, i) => (i === idx ? { ...v, price: Number(e.target.value) } : v))
                    )
                  }
                />
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Input
                      label="Stock"
                      type="number"
                      value={variant.stockQuantity}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx ? { ...v, stockQuantity: Number(e.target.value) } : v
                          )
                        )
                      }
                    />
                  </div>
                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                      className="mb-1 rounded-md p-2 text-red-600 hover:bg-red-50"
                      aria-label="Remove variant"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => navigate('/admin/products')}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saveMutation.isPending}>
            {isEdit ? 'Update Product' : 'Publish Product'}
          </Button>
        </div>
      </form>
    </div>
  );
}
