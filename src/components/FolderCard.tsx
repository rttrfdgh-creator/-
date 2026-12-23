import { useState } from 'react';
import { Check, Copy, ExternalLink, FolderOpen } from 'lucide-react';
import { FOLDER_URL } from '../data';
import { copyTextReliably } from '../utils/clipboard';
import { QrCodeBox } from './QrCodeBox';

export function FolderCard() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyTextReliably(FOLDER_URL);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 mt-5">
      <div className="flex items-center gap-2 mb-4">
        <FolderOpen className="w-5 h-5 text-[var(--accent)]" />
        <h3 className="text-lg font-bold text-[var(--ink)]">مجلد ملفات PDF للمراجعة</h3>
      </div>
      <div className="flex flex-col sm:flex-row items-center gap-5">
        <QrCodeBox value={FOLDER_URL} size={156} />
        <div className="flex-1 text-center sm:text-right space-y-3">
          <p className="text-sm text-[var(--muted)] leading-relaxed">
            امسحي رمز الاستجابة السريعة بكاميرا الجوال لفتح مجلد ملفات المراجعة وملخصات المواد، أو استخدمي الأزرار أدناه.
          </p>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 no-print">
            <a
              href={FOLDER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" />
              فتح المجلد
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink)] hover:bg-[var(--border)]/40 transition-colors whitespace-nowrap cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[var(--success)]" /> : <Copy className="w-4 h-4" />}
              {copied ? 'تم نسخ الرابط' : 'نسخ الرابط'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
