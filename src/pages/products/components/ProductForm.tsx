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
import { branchApi, warehouseApi } from '@services/operation/operation.api';
import type { Branch, Warehouse } from '@services/operation/operation.types';
import { formatVndInput, parseVndInput } from '@utils/formatters';

export interface ProductFormValues extends CreateProductPayload {
  imageUrl?: string;
  imageAlt?: string;
  imageFile?: File;
  createInitialStock?: boolean;
  branchId?: string;
  warehouseId?: string;
  batchNo?: string;
  manufactureDate?: string;
  expiryDate?: string;
  initialQuantity?: number;
  unitCost?: number;
}

interface ProductFormProps {
  initialData?: Product;
  onSubmit: (data: ProductFormValues) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

const RequiredLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <>
    {typeof children === 'string' ? children.replace(/\s*\*+\s*$/, '') : children}
    <span className="ml-1 text-red-600" aria-hidden="true">*</span>
  </>
);

const ProductForm: React.FC<ProductFormProps> = ({ initialData, onSubmit, onCancel, isLoading }) => {
  const { t } = useTranslation('catalog');
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [localImagePreview, setLocalImagePreview] = useState('');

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
    imageFile: undefined,
    createInitialStock: !initialData,
    branchId: '',
    warehouseId: '',
    batchNo: '',
    manufactureDate: '',
    expiryDate: '',
    initialQuantity: 1,
    unitCost: Number(initialData?.basePrice || 0),
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cats, brs, branchRes, warehouseRes] = await Promise.all([
          catalogService.getCategories(),
          catalogService.getBrands(),
          branchApi.list({ page: 1, limit: 100 }),
          warehouseApi.list({ page: 1, limit: 100 }),
        ]);
        setCategories(cats);
        setBrands(brs);
        setBranches(branchRes.items);
        setWarehouses(warehouseRes.items);
        if (!initialData) {
          const firstBranch = branchRes.items[0];
          const firstWarehouse =
            warehouseRes.items.find((warehouse) => warehouse.branchId === firstBranch?.id) ??
            warehouseRes.items[0];
          setFormData((previous) => ({
            ...previous,
            branchId: previous.branchId || firstBranch?.id || '',
            warehouseId: previous.warehouseId || firstWarehouse?.id || '',
          }));
        }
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

  const handleMoneyChange = (name: 'basePrice' | 'unitCost', value: string) => {
    setFormData((previous) => ({
      ...previous,
      [name]: parseVndInput(value),
    }));
  };

  const handleImageFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      window.alert('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      window.alert('Ảnh phải nhỏ hơn 5 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setLocalImagePreview(String(reader.result || ''));
    reader.readAsDataURL(file);
    setFormData((previous) => ({
      ...previous,
      imageFile: file,
      imageAlt: previous.imageAlt || previous.name,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      formData.createInitialStock &&
      formData.manufactureDate &&
      formData.expiryDate &&
      new Date(formData.manufactureDate) >= new Date(formData.expiryDate)
    ) {
      window.alert('Ngày sản xuất phải trước hạn sử dụng.');
      return;
    }
    onSubmit(formData);
  };

  const availableWarehouses = formData.branchId
    ? warehouses.filter((warehouse) => warehouse.branchId === formData.branchId)
    : warehouses;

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
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.form.labels.name')}</RequiredLabel></label>
                <input type="text" name="name" value={formData.name} onChange={handleNameChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground" placeholder={t('products.form.placeholders.name')} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.form.labels.slug')}</RequiredLabel></label>
                <input type="text" name="slug" value={formData.slug} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/60 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none font-mono text-xs text-foreground" placeholder={t('products.form.placeholders.slug')} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.fields.status')}</RequiredLabel></label>
                <select name="status" value={formData.status} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground">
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

          {!initialData && (
            <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
              <h3 className="text-lg font-bold text-foreground mb-6">Tồn kho ban đầu</h3>
              <p className="mb-4 text-sm text-muted-foreground">
                Bắt buộc nhập tồn kho để hệ thống xác định số lượng còn hàng và hết hàng.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Chi nhánh</RequiredLabel></label>
                    <select
                      name="branchId"
                      value={formData.branchId || ''}
                      onChange={(event) => {
                        const branchId = event.target.value;
                        const firstWarehouse = warehouses.find((warehouse) => warehouse.branchId === branchId);
                        setFormData((previous) => ({
                          ...previous,
                          branchId,
                          warehouseId: firstWarehouse?.id || '',
                        }));
                      }}
                      required
                      className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl"
                    >
                      <option value="">Chọn chi nhánh</option>
                      {branches.map((branch) => (
                        <option key={branch.id} value={branch.id}>{branch.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Kho nhập</RequiredLabel></label>
                    <select name="warehouseId" value={formData.warehouseId || ''} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl">
                      <option value="">Chọn kho</option>
                      {availableWarehouses.map((warehouse) => (
                        <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Mã lô</RequiredLabel></label>
                    <input name="batchNo" value={formData.batchNo || ''} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Số lượng nhập</RequiredLabel></label>
                    <input type="number" min={1} name="initialQuantity" value={formData.initialQuantity || 1} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Ngày sản xuất</RequiredLabel></label>
                    <input type="date" name="manufactureDate" value={formData.manufactureDate || ''} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Hạn sử dụng</RequiredLabel></label>
                    <input type="date" name="expiryDate" value={formData.expiryDate || ''} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Giá vốn</RequiredLabel></label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        name="unitCost"
                        value={formatVndInput(formData.unitCost)}
                        onChange={(event) => handleMoneyChange('unitCost', event.target.value)}
                        required
                        placeholder="Ví dụ: 12.000"
                        className="w-full rounded-xl border border-border bg-muted/40 px-4 py-2.5 pr-16 text-right font-semibold"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-bold text-muted-foreground">VND</span>
                    </div>
                  </div>
              </div>
            </div>
          )}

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
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.fields.category')}</RequiredLabel></label>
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
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.fields.brand')}</RequiredLabel></label>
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
                <label className="block text-sm font-bold text-muted-foreground mb-2">Tải ảnh từ máy</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageFileChange}
                  className="block w-full rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:py-2 file:font-semibold file:text-primary-foreground"
                />
                <p className="mt-1 text-xs text-muted-foreground">JPG, PNG hoặc WebP; tối đa 5 MB.</p>
              </div>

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

              {localImagePreview || formData.imageUrl ? (
                <img
                  src={localImagePreview || formData.imageUrl}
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
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.fields.sku')}</RequiredLabel></label>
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
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.form.labels.basePrice')}</RequiredLabel></label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    name="basePrice"
                    value={formatVndInput(formData.basePrice)}
                    onChange={(event) => handleMoneyChange('basePrice', event.target.value)}
                    required
                    placeholder="Ví dụ: 12.000"
                    className="w-full rounded-xl border border-border bg-muted/40 px-4 py-2.5 pr-16 text-right text-lg font-bold text-blue-600 outline-none transition-all focus:border-ring focus:ring-2 focus:ring-ring dark:text-blue-400"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-bold text-muted-foreground">VND</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.form.labels.baseUnit')}</RequiredLabel></label>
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
