import React from 'react';
import { ProductVariant } from '@services/catalog/catalog.types';
import { Layers, Plus, Edit2, Trash2 } from 'lucide-react';

interface ProductVariantTableProps {
  variants: ProductVariant[];
}

const ProductVariantTable: React.FC<ProductVariantTableProps> = ({ variants }) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-gray-900 flex items-center">
          <Layers size={20} className="mr-2 text-blue-600" />
          Product Variants
        </h3>
        <button className="flex items-center text-xs font-bold text-blue-600 hover:text-blue-700">
          <Plus size={14} className="mr-1" />
          Add Variant
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-4 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">SKU</th>
              <th className="px-4 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Variant Name</th>
              <th className="px-4 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Unit</th>
              <th className="px-4 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Price</th>
              <th className="px-4 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 text-sm">
            {variants.map((variant) => (
              <tr key={variant.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-mono text-xs">{variant.sku}</td>
                <td className="px-4 py-3 font-medium text-gray-700">{variant.name}</td>
                <td className="px-4 py-3 text-gray-500">{variant.unit}</td>
                <td className="px-4 py-3 font-bold text-blue-600">{variant.price.toLocaleString()} ₫</td>
                <td className="px-4 py-3">
                  {variant.isActive ? (
                    <span className="text-[10px] font-bold text-green-600 uppercase">Active</span>
                  ) : (
                    <span className="text-[10px] font-bold text-red-600 uppercase">Inactive</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end space-x-1">
                    <button className="p-1 text-gray-400 hover:text-blue-600 transition-colors">
                      <Edit2 size={14} />
                    </button>
                    <button className="p-1 text-gray-400 hover:text-red-600 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {variants.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400 italic">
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

