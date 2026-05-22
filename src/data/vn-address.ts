export type VnWard = { code: string; name: string };
export type VnProvince = { code: string; name: string; wards: VnWard[] };

export const VN_PROVINCES: VnProvince[] = [
  {
    code: 'HCM',
    name: 'TP. Hồ Chí Minh',
    wards: [
      { code: 'HCM-Q1', name: 'Phường Bến Nghé' },
      { code: 'HCM-Q3', name: 'Phường Võ Thị Sáu' },
      { code: 'HCM-TD', name: 'Phường Thủ Đức' },
    ],
  },
  {
    code: 'HN',
    name: 'Hà Nội',
    wards: [
      { code: 'HN-BD', name: 'Phường Điện Biên' },
      { code: 'HN-CG', name: 'Phường Dịch Vọng' },
      { code: 'HN-DD', name: 'Phường Láng Thượng' },
    ],
  },
  {
    code: 'DN',
    name: 'Đà Nẵng',
    wards: [
      { code: 'DN-HC', name: 'Phường Hải Châu' },
      { code: 'DN-ST', name: 'Phường Sơn Trà' },
      { code: 'DN-TK', name: 'Phường Thanh Khê' },
    ],
  },
];

