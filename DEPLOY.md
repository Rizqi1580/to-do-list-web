# Deploy ke Vercel (gratis)

Frontend dan backend dideploy sebagai **dua project Vercel terpisah** dari repo yang sama.

| Bagian   | Root Directory | Layanan tambahan                        |
| -------- | -------------- | --------------------------------------- |
| Backend  | `backend`      | Neon Postgres, Vercel Blob, Vercel Cron |
| Frontend | `frontend`     | –                                       |

## 1. Backend

1. Push repo ini ke GitHub.
2. Di Vercel: **Add New → Project**, pilih repo, isi **Root Directory = `backend`**.
   Framework akan terdeteksi sebagai **NestJS**. Deploy pertama boleh gagal, karena env belum diisi.
3. Tab **Storage** pada project backend:
   - **Create Database → Neon (Postgres)**, hubungkan ke project. Ini otomatis mengisi `DATABASE_URL` dan `DATABASE_URL_UNPOOLED`.
   - **Create → Blob**, hubungkan ke project. Ini otomatis mengisi `BLOB_READ_WRITE_TOKEN`.
4. **Settings → Environment Variables**, tambahkan:

   | Nama            | Isi                                                                      |
   | --------------- | ------------------------------------------------------------------------ |
   | `JWT_SECRET`    | string acak panjang (mis. dari https://generate-secret.vercel.app/32)    |
   | `CRON_SECRET`   | string acak lain                                                         |
   | `FRONTEND_URL`  | URL frontend, mis. `https://nama-frontend.vercel.app` (isi setelah langkah 2 frontend) |
   | `SMTP_HOST` dll | lihat `backend/.env.example` (mis. Gmail + App Password)                 |

5. Buat tabel database (cukup sekali, dari laptop):

   ```bash
   cd backend
   npx vercel link          # pilih project backend
   npx vercel env pull .env # ambil env dari Vercel ke file .env lokal
   pnpm install
   pnpm db:migrate          # membuat tabel di Neon
   pnpm db:seed-admin       # opsional: membuat akun admin (ADMIN_EMAIL / ADMIN_PASSWORD di .env)
   ```

6. **Deployments → Redeploy**. Cek dengan membuka URL backend: harus muncul `Hello World!`.

## 2. Frontend

1. **Add New → Project**, repo yang sama, **Root Directory = `frontend`**.
2. Environment Variable: `NEXT_PUBLIC_API_BASE` = URL backend, mis. `https://nama-backend.vercel.app` (tanpa `/` di akhir).
3. Deploy.
4. Kembali ke project **backend**, isi/periksa `FRONTEND_URL` dengan URL frontend ini, lalu redeploy backend.

## Pengingat email deadline

`backend/vercel.json` menjadwalkan `GET /cron/deadline-reminders` **sekali sehari pukul 08:00 WIB**
(batas paket Hobby). Email dikirim untuk todo yang deadline-nya dalam 25 jam ke depan.

Kalau ingin pengecekan **tiap jam**, buat job gratis di https://cron-job.org:

- URL: `https://nama-backend.vercel.app/cron/deadline-reminders`
- Header: `Authorization: Bearer <isi CRON_SECRET>`

## Development lokal

Backend sekarang memakai Postgres dan Vercel Blob, bukan SQLite dan folder `uploads/`.
Untuk lokal, cukup jalankan `npx vercel env pull .env` (langkah 1.5), lalu `pnpm start:dev`.
Data lokal dan production akan sama, kecuali Anda membuat branch database terpisah di Neon.

## Batasan paket gratis

- Upload file maksimal ±4.5 MB per request (batas Vercel Functions).
- Vercel Blob gratis 1 GB.
- Neon gratis: database tidur saat tidak dipakai, jadi request pertama bisa sedikit lebih lambat.
