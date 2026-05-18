import React from 'react';
import { ProductImage } from '@services/catalog/catalog.types';
import { Image as ImageIcon, Plus } from 'lucide-react';

interface ProductImageListProps {
  images: ProductImage[];
}

const ProductImageList: React.FC<ProductImageListProps> = ({ images }) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-gray-900 flex items-center">
          <ImageIcon size={20} className="mr-2 text-blue-600" />
          Product Images
        </h3>
        <button className="flex items-center text-xs font-bold text-blue-600 hover:text-blue-700">
          <Plus size={14} className="mr-1" />
          Add Image
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {images.map((image) => (
          <div key={image.id} className="group relative aspect-square bg-gray-50 rounded-xl border border-gray-100 overflow-hidden">
            <img 
              src={image.url} 
              alt={image.alt || 'Product Image'} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
            />
            <div className="absolute top-2 right-2 bg-white/90 px-2 py-0.5 rounded text-[10px] font-bold text-gray-600 border border-gray-100">
              Order: {image.sortOrder}
            </div>
          </div>
        ))}
        {images.length === 0 && (
          <div className="col-span-full py-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <ImageIcon className="mx-auto text-gray-300 mb-2" size={32} />
            <p className="text-xs text-gray-500 font-medium">No images uploaded yet</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductImageList;

