import { Injectable, Logger } from '@nestjs/common';
import { del, put } from '@vercel/blob';

/**
 * Menyimpan file upload (avatar & lampiran todo) ke Vercel Blob.
 * Filesystem di Vercel bersifat sementara, jadi file tidak boleh disimpan ke disk.
 * Membutuhkan env BLOB_READ_WRITE_TOKEN (otomatis terisi saat Blob store
 * dihubungkan ke project Vercel).
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);

  /** Upload file dan kembalikan URL publiknya. */
  async upload(folder: string, filename: string, file: Express.Multer.File): Promise<string> {
    const blob = await put(`${folder}/${this.sanitize(filename)}`, file.buffer, {
      access: 'public',
      contentType: file.mimetype,
      addRandomSuffix: true,
    });
    return blob.url;
  }

  /** Hapus file berdasarkan URL. Kegagalan hanya dicatat agar tidak menggagalkan request. */
  async remove(url: string | null | undefined): Promise<void> {
    if (!url || !url.startsWith('https://')) return;
    try {
      await del(url);
    } catch (error) {
      this.logger.warn(`Gagal menghapus file ${url}: ${error}`);
    }
  }

  /** Hanya huruf, angka, titik, minus dan underscore, supaya URL tidak perlu di-encode. */
  private sanitize(name: string): string {
    return name.replace(/[^a-zA-Z0-9._-]/g, '_');
  }
}
