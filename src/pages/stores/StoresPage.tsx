import React, { useEffect, useState } from 'react';
import { branchApi } from '@services/operation/operation.api';

const StoresPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await branchApi.list({ page: 1, limit: 50 });
        setItems(res.items);
      } catch {
        setError('Danh sách nhà thuốc công khai chưa hỗ trợ trong demo.');
      }
    };
    void load();
  }, []);

  return (
    <div data-testid="public-stores-page" className="space-y-3">
      <h1 className="text-2xl font-bold">Nhà thuốc / Cửa hàng</h1>
      {error && <div className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm">{error}</div>}
      <div data-testid="public-store-list" className="space-y-3">
        {items.map((x) => (
          <div data-testid="public-store-card" key={x.id} className="rounded border bg-white p-3">
            <div className="font-semibold">{x.name}</div>
            <div className="text-sm text-slate-600">{x.address || '-'}</div>
            <div className="text-sm text-slate-600">{x.phone || '-'}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StoresPage;
