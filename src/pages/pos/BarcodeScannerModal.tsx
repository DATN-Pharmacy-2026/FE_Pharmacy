import React, { useEffect, useRef, useState } from 'react';
import { AppButton } from '@components/common';

type BarcodeScannerModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onDetected: (code: string) => void | Promise<void>;
};

type DetectedBarcode = {
  rawValue?: string;
};

type BarcodeDetectorLike = {
  detect: (source: ImageBitmapSource) => Promise<DetectedBarcode[]>;
};

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike;

const getBarcodeDetector = (): BarcodeDetectorCtor | null => {
  if (typeof window === 'undefined') return null;
  return ((window as Window & { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector ?? null) as BarcodeDetectorCtor | null;
};

const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({ isOpen, onClose, onDetected }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const closingRef = useRef(false);
  const [error, setError] = useState('');
  const [isPreparing, setIsPreparing] = useState(false);

  const stopScanner = () => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopScanner();
      setError('');
      setIsPreparing(false);
      return;
    }

    let cancelled = false;
    closingRef.current = false;

    const startScanner = async () => {
      const BarcodeDetectorApi = getBarcodeDetector();
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Không thể mở camera. Vui lòng kiểm tra trình duyệt hoặc dùng máy quét mã vạch.');
        return;
      }
      if (!BarcodeDetectorApi) {
        setError('Trình duyệt hiện tại chưa hỗ trợ quét mã bằng camera. Vui lòng dùng máy quét mã vạch hoặc nhập mã bằng tay.');
        return;
      }

      try {
        setIsPreparing(true);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        detectorRef.current = new BarcodeDetectorApi({
          formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e', 'qr_code'],
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const scanFrame = async () => {
          if (
            cancelled ||
            closingRef.current ||
            !videoRef.current ||
            !detectorRef.current ||
            videoRef.current.readyState < HTMLMediaElement.HAVE_CURRENT_DATA
          ) {
            frameRef.current = window.requestAnimationFrame(scanFrame);
            return;
          }

          try {
            const detected = await detectorRef.current.detect(videoRef.current);
            const code = detected.find((item) => item.rawValue?.trim())?.rawValue?.trim();
            if (code) {
              closingRef.current = true;
              stopScanner();
              await onDetected(code);
              onClose();
              return;
            }
          } catch {
            // Ignore per-frame read failures and continue scanning.
          }

          frameRef.current = window.requestAnimationFrame(scanFrame);
        };

        frameRef.current = window.requestAnimationFrame(scanFrame);
      } catch (cameraError: any) {
        const message = String(cameraError?.message || '').toLowerCase();
        if (message.includes('permission') || message.includes('denied')) {
          setError('Không thể mở camera. Vui lòng kiểm tra quyền truy cập camera hoặc dùng máy quét mã vạch.');
        } else if (message.includes('notfound') || message.includes('requested device not found')) {
          setError('Không tìm thấy camera trên thiết bị.');
        } else {
          setError('Không thể mở camera. Vui lòng kiểm tra quyền truy cập camera hoặc dùng máy quét mã vạch.');
        }
      } finally {
        if (!cancelled) setIsPreparing(false);
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      closingRef.current = true;
      stopScanner();
    };
  }, [isOpen, onClose, onDetected]);

  if (!isOpen) return null;

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'>
      <div className='w-full max-w-xl rounded-2xl bg-card p-4 shadow-xl'>
        <div className='mb-4 flex items-center justify-between gap-3'>
          <div>
            <div className='text-lg font-semibold text-foreground'>Quét mã vạch</div>
            <div className='text-sm text-muted-foreground'>Đưa mã vạch vào khung quét.</div>
          </div>
          <AppButton variant='outline' onClick={onClose}>
            Đóng
          </AppButton>
        </div>

        <div className='overflow-hidden rounded-xl border border-border bg-black'>
          <video ref={videoRef} className='h-[320px] w-full object-cover' muted playsInline />
        </div>

        {isPreparing && <div className='mt-3 text-sm text-muted-foreground'>Đang khởi tạo camera...</div>}
        {error && <div className='mt-3 text-sm text-red-600'>{error}</div>}
      </div>
    </div>
  );
};

export default BarcodeScannerModal;
