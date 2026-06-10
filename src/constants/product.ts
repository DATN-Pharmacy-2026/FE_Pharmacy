import { ProductStatus } from '@services/catalog/catalog.types';

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  DRAFT: 'Draft',
  DISCONTINUED: 'Discontinued',
};

export const PRODUCT_STATUS_COLORS: Record<ProductStatus, string> = {
  ACTIVE: 'green',
  INACTIVE: 'red',
  DRAFT: 'gray',
  DISCONTINUED: 'amber',
};

export const DOSAGE_FORMS = [
  'Tablet',
  'Capsule',
  'Effervescent Tablet',
  'Liquid',
  'Syrup',
  'Injection',
  'Cream',
  'Ointment',
  'Gel',
  'Powder',
  'Drops',
  'Nasal Spray',
  'Eye Drops',
  'Patch',
  'Suppository',
];

export const UNITS = [
  { value: 'Box', label: 'Hộp' },
  { value: 'Strip', label: 'Vỉ' },
  { value: 'Tablet', label: 'Viên' },
  { value: 'Bottle', label: 'Chai' },
  { value: 'Tube', label: 'Tuýp' },
  { value: 'Sachet', label: 'Gói' },
  { value: 'Vial', label: 'Lọ' },
  { value: 'Ampoule', label: 'Ống' },
  { value: 'Capsule', label: 'Viên nang' },
  { value: 'Pcs', label: 'Cái' },
];
