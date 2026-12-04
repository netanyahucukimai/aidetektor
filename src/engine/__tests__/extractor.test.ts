import { describe, expect, it } from 'vitest';
import {
  DocumentExtractionError,
  extractDocumentFromFile,
} from '../../extractors/documentExtractor';

describe('Document Extractor — Validasi Format, Ukuran, & TXT', () => {
  it('menolak file dengan format tidak didukung secara ramah', async () => {
    const badFile = new File(['abc'], 'lampiran_tidak_didukung.xyz', {
      type: 'application/octet-stream',
    });

    await expect(extractDocumentFromFile(badFile)).rejects.toMatchObject({
      name: 'DocumentExtractionError',
      code: 'unsupported_format',
    });
  });

  it('menolak file kosong (0 byte)', async () => {
    const emptyFile = new File([], 'kosong.txt', { type: 'text/plain' });

    await expect(extractDocumentFromFile(emptyFile)).rejects.toBeInstanceOf(
      DocumentExtractionError
    );
    await expect(extractDocumentFromFile(emptyFile)).rejects.toMatchObject({
      code: 'empty_file',
    });
  });

  it('menolak file yang melampaui batas ukuran aman', async () => {
    const bigPayload = new Uint8Array(3 * 1024 * 1024); // 3 MB
    const bigFile = new File([bigPayload], 'dokumen_besar.txt', {
      type: 'text/plain',
    });

    await expect(extractDocumentFromFile(bigFile, 2)).rejects.toMatchObject({
      code: 'file_too_large',
    });
  });

  it('mengekstrak file .txt UTF-8 dengan akurat', async () => {
    const content = 'Paragraf pertama penelitian akademik.\n\nParagraf kedua evaluasi.';
    const txtFile = new File([content], 'naskah_uji.txt', { type: 'text/plain' });

    const extracted = await extractDocumentFromFile(txtFile);
    expect(extracted.sourceType).toBe('txt');
    expect(extracted.documentName).toBe('naskah_uji.txt');
    expect(extracted.text).toContain('Paragraf pertama');
    expect(extracted.fileSizeBytes).toBeGreaterThan(0);
  });
});
