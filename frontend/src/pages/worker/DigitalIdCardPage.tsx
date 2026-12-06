import { useEffect, useState } from 'react';
import { Copy, Download, Printer } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { WorkerLayout } from '../../components/WorkerLayout';
import { useAuth } from '../../context/AuthContext';

interface QrData {
  workerCode: string;
  publicUrl: string;
  qrDataUrl: string;
  qrSvg: string;
}

export function DigitalIdCardPage() {
  const { user, workerProfile } = useAuth();
  const [qr, setQr] = useState<QrData | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<QrData>('/api/v1/workers/me/qr')
      .then(setQr)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to generate QR'));
  }, []);

  const handleCopy = async () => {
    if (!qr) return;
    await navigator.clipboard.writeText(qr.publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPng = () => {
    if (!qr) return;
    const link = document.createElement('a');
    link.href = qr.qrDataUrl;
    link.download = `${qr.workerCode}-qr.png`;
    link.click();
  };

  return (
    <WorkerLayout
      title="Digital Worker ID"
      subtitle="Share or print your QR-enabled KAAM-SETU identity card."
      actions={
        <div className="flex gap-2 no-print">
          <button
            onClick={handleDownloadPng}
            disabled={!qr}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            Download QR
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            <Printer className="w-4 h-4" />
            Print ID Card
          </button>
        </div>
      }
    >
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
          {error}
        </div>
      )}

      {qr && user && workerProfile && (
        <div className="max-w-lg mx-auto bg-white border-2 border-slate-300 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <div className="text-xs font-bold tracking-wider uppercase text-indigo-600">
                KAAM-SETU WORKER ID
              </div>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">{user.fullName}</h2>
              <p className="text-sm font-medium text-slate-600">{workerProfile.profession}</p>
            </div>
            <div className="text-right">
              <div className="font-mono text-sm font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-800">
                {qr.workerCode}
              </div>
              <div className="text-xs text-slate-500 mt-1">{workerProfile.city}</div>
            </div>
          </div>

          <div className="py-6 flex flex-col items-center">
            <img
              src={qr.qrDataUrl}
              alt={`QR Code for ${qr.workerCode}`}
              className="w-52 h-52 border border-slate-200 rounded-xl p-2 bg-white"
            />
            <p className="text-xs text-slate-500 mt-3 text-center">
              Scan to view verified work portfolio and availability
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-2 text-xs no-print">
            <span className="truncate text-slate-600 font-mono">{qr.publicUrl}</span>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        </div>
      )}
    </WorkerLayout>
  );
}
