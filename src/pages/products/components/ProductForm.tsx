import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { catalogService } from '@services/catalog/catalog.service';
import {
  Category,
  Brand,
  Product,
  CreateProductPayload,
  ProductStatus,
} from '@services/catalog/catalog.types';
import { DOSAGE_FORMS, UNITS } from '@constants/product';
import { ImagePlus, Save, Info, Pill } from 'lucide-react';
import { AppButton } from '@components/common';

export interface ProductFormValues extends CreateProductPayload {
  imageUrl?: string;
  imageAlt?: string;
}

interface ProductFormProps {
  initialData?: Product;
  onSubmit: (data: ProductFormValues) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

const ProductForm: React.FC<ProductFormProps> = ({ initialData, onSubmit, onCancel, isLoading }) => {
  const { t } = useTranslation('catalog');
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [formData, setFormData] = useState<ProductFormValues>({
    categoryId: initialData?.categoryId || '',
    brandId: initialData?.brandId || '',
    sku: initialData?.sku || '',
    barcode: initialData?.barcode || '',
    name: initialData?.name || '',
    slug: initialData?.slug || '',
    description: initialData?.description || '',
    activeIngredient: initialData?.activeIngredient || '',
    dosageForm: initialData?.dosageForm || 'Tablet',
    strength: initialData?.strength || '',
    registrationNumber: initialData?.registrationNumber || '',
    requiresPrescription: initialData?.requiresPrescription || false,
    unit: initialData?.unit || 'Box',
    basePrice: initialData?.basePrice || 0,
    status: (initialData?.status as ProductStatus) || 'DRAFT',
    imageUrl: initialData?.images?.[0]?.url || '',
    imageAlt: initialData?.images?.[0]?.alt || initialData?.name || '',
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cats, brs] = await Promise.all([catalogService.getCategories(), catalogService.getBrands()]);
        setCategories(cats);
        setBrands(brs);
      } catch (error) {
        console.error('Failed to fetch form data', error);
      }
    };
    fetchData();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? Number(val) : val,
    }));
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    const slug = name.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
    setFormData((prev) => ({
      ...prev,
      name,
      slug,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center">
              <Info size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
              {t('products.form.sections.general')}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.form.labels.name')}</label>
                <input type="text" name="name" value={formData.name} onChange={handleNameChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground" placeholder={t('products.form.placeholders.name')} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.form.labels.slug')}</label>
                <input type="text" name="slug" value={formData.slug} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/60 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none font-mono text-xs text-foreground" placeholder={t('products.form.placeholders.slug')} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.status')}</label>
                <select name="status" value={formData.status} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground">
                  {(['ACTIVE', 'INACTIVE', 'DRAFT', 'DISCONTINUED'] as ProductStatus[]).map((value) => (
                    <option key={value} value={value} className="bg-card text-foreground">
                      {t(`products.status.${value}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.form.labels.description')}</label>
                <textarea name="description" value={formData.description} onChange={handleChange} rows={4} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground" placeholder={t('products.form.placeholders.description')}></textarea>
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center">
              <Pill size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
              {t('products.form.sections.pharmacy')}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.activeIngredient')}</label>
                <input type="text" name="activeIngredient" value={formData.activeIngredient} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground" placeholder={t('products.form.placeholders.activeIngredient')} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.dosageForm')}</label>
                <select name="dosageForm" value={formData.dosageForm} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground">
                  {DOSAGE_FORMS.map((form) => (
                    <option key={form} value={form} className="bg-card text-foreground">
                      {form}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.strength')}</label>
                <input type="text" name="strength" value={formData.strength} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground" placeholder={t('products.form.placeholders.strength')} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.registrationNumber')}</label>
                <input type="text" name="registrationNumber" value={formData.registrationNumber} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground" placeholder={t('products.form.placeholders.registrationNumber')} />
              </div>

              <div className="flex items-center pt-4 md:col-span-2">
                <label className="flex items-center text-sm font-bold text-red-600 dark:text-red-400 cursor-pointer">
                  <input type="checkbox" name="requiresPrescription" checked={formData.requiresPrescription} onChange={handleChange} className="w-5 h-5 mr-2 rounded border-border bg-muted/40 text-red-600 dark:text-red-400 focus:ring-red-500" />
                  {t('products.form.labels.requiresPrescription')}
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6">{t('products.form.sections.categorization')}</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.category')} *</label>
                <select name="categoryId" value={formData.categoryId} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground">
                  <option value="" className="bg-card text-foreground">{t('products.form.placeholders.selectCategory')}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id} className="bg-card text-foreground">
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.brand')} *</label>
                <select name="brandId" value={formData.brandId} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground">
                  <option value="" className="bg-card text-foreground">{t('products.form.placeholders.selectBrand')}</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id} className="bg-card text-foreground">
                      {brand.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center">
              <ImagePlus size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
              Ảnh sản phẩm
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">URL ảnh</label>
                <input
                  type="url"
                  name="imageUrl"
                  value={formData.imageUrl || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                  placeholder="https://example.com/product.jpg"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Mô tả ảnh</label>
                <input
                  type="text"
                  name="imageAlt"
                  value={formData.imageAlt || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                  placeholder={formData.name || 'Tên sản phẩm'}
                />
              </div>

              {formData.imageUrl ? (
                <img
                  src={formData.imageUrl}
                  alt={formData.imageAlt || formData.name || 'Ảnh sản phẩm'}
                  className="aspect-square w-full rounded-xl border border-border object-cover bg-muted/30"
                  loading="lazy"
                />
              ) : (
                <div className="aspect-square w-full rounded-xl border border-dashed border-border bg-muted/30 flex items-center justify-center text-sm text-muted-foreground">
                  Nhập URL để xem trước ảnh
                </div>
              )}
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6">{t('products.form.sections.inventoryIds')}</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.sku')} *</label>
                <input type="text" name="sku" value={formData.sku} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none font-mono text-foreground" placeholder={t('products.form.placeholders.sku')} />
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.barcode')}</label>
                <input type="text" name="barcode" value={formData.barcode} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none font-mono text-foreground" placeholder={t('products.form.placeholders.barcode')} />
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6">{t('products.form.sections.pricing')}</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.form.labels.basePrice')}</label>
                <input type="number" name="basePrice" value={formData.basePrice} onChange={handleChange} required min="0" className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-lg font-bold text-blue-600 dark:text-blue-400" />
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.form.labels.baseUnit')}</label>
                <select name="unit" value={formData.unit} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground">
                  {UNITS.map((unit) => (
                    <option key={unit} value={unit} className="bg-card text-foreground">
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end space-x-4 border-t border-border pt-8">
        <AppButton type="button" onClick={onCancel} variant="outline" className="px-6 font-bold">
          {t('products.form.actions.cancel')}
        </AppButton>
        <AppButton type="submit" disabled={isLoading} loading={isLoading} className="px-8 font-bold shadow-lg shadow-blue-500/10">
          <Save size={20} className="mr-2" />
          {initialData ? t('products.form.actions.update') : t('products.form.actions.create')}
        </AppButton>
      </div>
    </form>
  );
};

export default ProductForm;
