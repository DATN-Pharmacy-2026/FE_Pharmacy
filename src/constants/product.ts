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
  'Box',
  'Bottle',
  'Tube',
  'Vial',
  'Strip',
  'Tablet',
  'Capsule',
  'Pcs',
  'Sachet',
  'Ampoule',
];
