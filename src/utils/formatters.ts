export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateTimeID(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatNumberID(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value);
}

export function formatSourceTypeLabel(type: 'paste' | 'docx' | 'pdf' | 'txt'): string {
  switch (type) {
    case 'docx':
      return 'Microsoft Word (.docx)';
    case 'pdf':
      return 'Dokumen PDF (.pdf)';
    case 'txt':
      return 'Teks Polos (.txt)';
    case 'paste':
      return 'Tempel Teks Langsung';
  }
}

export function sanitizeFilename(name: string): string {
  return name
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60) || 'Laporan_Academic_AI_Detector';
}
