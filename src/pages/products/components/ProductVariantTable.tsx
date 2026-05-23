import React from 'react';
import { ProductVariant } from '@services/catalog/catalog.types';
import { Layers, Plus, Edit2, Trash2 } from 'lucide-react';
import { AppButton } from '@components/common';

interface ProductVariantTableProps {
  variants: ProductVariant[];
}

const ProductVariantTable: React.FC<ProductVariantTableProps> = ({ variants }) => {
  return (
    <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-foreground flex items-center">
          <Layers size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
          Product Variants
        </h3>
        <AppButton variant="ghost" size="sm" className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">
          <Plus size={14} className="mr-1" />
          Add Variant
        </AppButton>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-muted/30 border-b border-border">
              <th className="px-4 py-3 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">SKU</th>
              <th className="px-4 py-3 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Variant Name</th>
              <th className="px-4 py-3 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Unit</th>
              <th className="px-4 py-3 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Price</th>
              <th className="px-4 py-3 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-[10px] font-bold text-muted-foreground uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {variants.map((variant) => (
              <tr key={variant.id} className="hover:bg-muted/40 transition-colors">
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{variant.sku}</td>
                <td className="px-4 py-3 font-medium text-foreground">{variant.name}</td>
                <td className="px-4 py-3 text-muted-foreground">{variant.unit}</td>
                <td className="px-4 py-3 font-bold text-blue-600 dark:text-blue-400">{variant.price.toLocaleString()} ₫</td>
                <td className="px-4 py-3">
                  {variant.isActive ? (
                    <span className="text-[10px] font-bold text-green-600 dark:text-green-400 uppercase">Active</span>
                  ) : (
                    <span className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase">Inactive</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end space-x-1">
                    <button className="p-1 text-muted-foreground hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                      <Edit2 size={14} />
                    </button>
                    <button className="p-1 text-muted-foreground hover:text-red-600 dark:hover:text-red-400 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {variants.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground italic">
                  No variants defined for this product.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProductVariantTable;

