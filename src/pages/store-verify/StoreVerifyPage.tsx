import React, { useState } from 'react';
import { AppButton, AppCard } from '@components/common';
import { storeVerifyApi } from '@services/operation/operation.api';

const StoreVerifyPage: React.FC = () => {
  const [barcode, setBarcode] = useState('');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const verify = async () => {
    if (!barcode.trim()) {
      setError('Vui long nhap barcode/SKU');
      return;
    }
    try {
      const res = await storeVerifyApi.verify({ barcode: barcode.trim() });
      setResult(res);
      setError(null);
    } catch {
      setResult(null);
      setError('Xac minh barcode chua ho tro trong demo');
    }
  };

  return (
    <div data-testid='store-verify-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>Xac minh barcode</h1>
      <div data-testid='barcode-verify-page' className='space-y-3'>
        <input data-testid='barcode-input' className='border rounded px-3 py-2 w-full max-w-md' value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder='Nhap barcode/SKU' />
        <div className='flex gap-2'>
          <AppButton data-testid='barcode-submit-button' onClick={verify}>Xac minh</AppButton>
          <AppButton data-testid='barcode-reset-button' variant='outline' onClick={() => { setBarcode(''); setResult(null); setError(null); }}>Reset</AppButton>
        </div>
        {(result || error) && (
          <AppCard>
            <div data-testid='barcode-result-card' className='text-sm'>
              {error ? error : JSON.stringify(result)}
            </div>
          </AppCard>
        )}
      </div>
    </div>
  );
};

export default StoreVerifyPage;

