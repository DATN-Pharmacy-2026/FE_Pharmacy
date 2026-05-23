import React, { useState, useEffect } from 'react';
import { catalogService } from '@services/catalog/catalog.service';
import { 
  Category, 
  Brand, 
  Product, 
  CreateProductPayload, 
  ProductStatus 
} from '@services/catalog/catalog.types';
import { PRODUCT_STATUS_LABELS, DOSAGE_FORMS, UNITS } from '@constants/product';
import { Save, X, Info, Pill } from 'lucide-react';
import { AppButton } from '@components/common';

interface ProductFormProps {
  initialData?: Product;
  onSubmit: (data: CreateProductPayload) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

const ProductForm: React.FC<ProductFormProps> = ({ 
  initialData, 
  onSubmit, 
  onCancel, 
  isLoading 
}) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  
  const [formData, setFormData] = useState<CreateProductPayload>({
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
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cats, brs] = await Promise.all([
          catalogService.getCategories(),
          catalogService.getBrands(),
        ]);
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
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(val) : val
    }));
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    const slug = name.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
    setFormData(prev => ({
      ...prev,
      name,
      slug
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Basic Information */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center">
              <Info size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
              General Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">Product Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleNameChange}
                  required
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                  placeholder="e.g. Paracetamol 500mg"
                />
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">Slug (URL identifier) *</label>
                <input
                  type="text"
                  name="slug"
                  value={formData.slug}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 bg-muted/60 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none font-mono text-xs text-foreground"
                  placeholder="paracetamol-500mg"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                >
                  {Object.entries(PRODUCT_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value} className="bg-card text-foreground">{label}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                  placeholder="Product detailed description..."
                ></textarea>
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center">
              <Pill size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
              Pharmacy Specifics
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">Active Ingredients</label>
                <input
                  type="text"
                  name="activeIngredient"
                  value={formData.activeIngredient}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                  placeholder="e.g. Paracetamol"
                />
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">Dosage Form</label>
                <select
                  name="dosageForm"
                  value={formData.dosageForm}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                >
                  {DOSAGE_FORMS.map(form => (
                    <option key={form} value={form} className="bg-card text-foreground">{form}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">Strength / Concentration</label>
                <input
                  type="text"
                  name="strength"
                  value={formData.strength}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                  placeholder="e.g. 500mg"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">Registration Number</label>
                <input
                  type="text"
                  name="registrationNumber"
                  value={formData.registrationNumber}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                  placeholder="e.g. VD-12345-21"
                />
              </div>

              <div className="flex items-center pt-4 md:col-span-2">
                <label className="flex items-center text-sm font-bold text-red-600 dark:text-red-400 cursor-pointer">
                  <input
                    type="checkbox"
                    name="requiresPrescription"
                    checked={formData.requiresPrescription}
                    onChange={handleChange}
                    className="w-5 h-5 mr-2 rounded border-border bg-muted/40 text-red-600 dark:text-red-400 focus:ring-red-500"
                  />
                  Requires Prescription
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Fields */}
        <div className="space-y-6">
          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6">Categorization</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Category *</label>
                <select
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                >
                  <option value="" className="bg-card text-foreground">Select Category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id} className="bg-card text-foreground">{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Brand *</label>
                <select
                  name="brandId"
                  value={formData.brandId}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                >
                  <option value="" className="bg-card text-foreground">Select Brand</option>
                  {brands.map(brand => (
                    <option key={brand.id} value={brand.id} className="bg-card text-foreground">{brand.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6">Inventory IDs</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">SKU *</label>
                <input
                  type="text"
                  name="sku"
                  value={formData.sku}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none font-mono text-foreground"
                  placeholder="PRD-001"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Barcode</label>
                <input
                  type="text"
                  name="barcode"
                  value={formData.barcode}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none font-mono text-foreground"
                  placeholder="893000000001"
                />
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6">Pricing & Unit</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Base Price (₫) *</label>
                <input
                  type="number"
                  name="basePrice"
                  value={formData.basePrice}
                  onChange={handleChange}
                  required
                  min="0"
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-lg font-bold text-blue-600 dark:text-blue-400"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Base Unit *</label>
                <select
                  name="unit"
                  value={formData.unit}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                >
                  {UNITS.map(unit => (
                    <option key={unit} value={unit} className="bg-card text-foreground">{unit}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end space-x-4 border-t border-border pt-8">
        <AppButton
          type="button"
          onClick={onCancel}
          variant="outline"
          className="px-6 font-bold"
        >
          Cancel
        </AppButton>
        <AppButton
          type="submit"
          disabled={isLoading}
          loading={isLoading}
          className="px-8 font-bold shadow-lg shadow-blue-500/10"
        >
          <Save size={20} className="mr-2" />
          {initialData ? 'Update Product' : 'Create Product'}
        </AppButton>
      </div>
    </form>
  );
};

export default ProductForm;

