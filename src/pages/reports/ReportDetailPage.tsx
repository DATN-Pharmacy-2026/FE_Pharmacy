import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { reportApi } from '@services/reporting/reporting.api';
import { AppButton, AppCard, ErrorState, LoadingState } from '@components/common';

const ReportDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const data = await reportApi.detail(id);
      setItem(data);
      setError(null);
    } catch {
      setError('Khong tai duoc chi tiet report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  if (loading) return <LoadingState />;
  if (error || !item) return <ErrorState title='Report detail' message={error || 'Not found'} retry={load} />;

  return (
    <div data-testid='report-detail-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>Report Detail</h1>
      <AppCard>
        <div className='space-y-1 text-sm'>
          <div>ID: {item.id}</div>
          <div>Type: {item.reportType || '-'}</div>
          <div data-testid='report-status-badge'>Status: {item.status || '-'}</div>
          <div>Created: {item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : '-'}</div>
        </div>
        <AppButton data-testid='report-process-button' className='mt-3' onClick={async () => { await reportApi.process(item.id); await load(); }}>Process</AppButton>
        {item.exportUrl && <a data-testid='report-export-link' className='underline text-sm ml-3' href={item.exportUrl} target='_blank' rel='noreferrer'>Tai export</a>}
      </AppCard>
    </div>
  );
};

export default ReportDetailPage;
