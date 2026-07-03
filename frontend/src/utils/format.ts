export const formatCurrency = (n: number): string => {
  const abs = Math.abs(n);
  const formatted = abs.toLocaleString('en-IN', { maximumFractionDigits: 0 });
  return (n < 0 ? '-' : '') + '₹' + formatted;
};

export const formatCurrencyShort = (n: number): string => {
  const abs = Math.abs(n);
  if (abs >= 10000000) return '₹' + (n / 10000000).toFixed(2) + ' Cr';
  if (abs >= 100000) return '₹' + (n / 100000).toFixed(2) + ' L';
  if (abs >= 1000) return '₹' + (n / 1000).toFixed(1) + 'K';
  return formatCurrency(n);
};

export const formatDate = (iso: string): string => {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
};

export const formatDateShort = (iso: string): string => {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  } catch {
    return iso;
  }
};

export const daysBetween = (a: string, b: string): number => {
  const d1 = new Date(a).getTime();
  const d2 = new Date(b).getTime();
  return Math.floor((d2 - d1) / (24 * 3600 * 1000));
};

export const isOverdue = (dueDate: string): boolean => {
  return new Date(dueDate).getTime() < Date.now();
};
