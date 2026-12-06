export function AvailabilityBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    AVAILABLE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    BUSY: 'bg-amber-50 text-amber-700 border-amber-200',
    UNAVAILABLE: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  const labels: Record<string, string> = {
    AVAILABLE: 'Available for Work',
    BUSY: 'Currently Busy',
    UNAVAILABLE: 'Temporarily Unavailable',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[status] || styles.UNAVAILABLE}`}
    >
      {labels[status] || status}
    </span>
  );
}

export function VerificationBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    VERIFIED: 'bg-blue-50 text-blue-700 border-blue-200',
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
    UNVERIFIED: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  const labels: Record<string, string> = {
    VERIFIED: 'Platform Verified',
    PENDING: 'Verification Pending',
    REJECTED: 'Verification Rejected',
    UNVERIFIED: 'Self-Reported (Unverified)',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[status] || styles.UNVERIFIED}`}
    >
      {labels[status] || status}
    </span>
  );
}
