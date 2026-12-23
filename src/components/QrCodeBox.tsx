import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeBoxProps {
  value: string;
  size?: number;
  className?: string;
  darkColor?: string;
}

export function QrCodeBox({
  value,
  size = 168,
  className = '',
  darkColor = '#4A1942',
}: QrCodeBoxProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size,
      margin: 2,
      color: {
        dark: darkColor,
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl bg-white p-2 text-xs text-[var(--muted)] ${className}`}
        style={{ width: size, height: size }}
      >
        رمز QR
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt="رمز الاستجابة السريعة"
      width={size}
      height={size}
      className={`rounded-xl bg-white p-1.5 border border-[var(--border)] ${className}`}
    />
  );
}
