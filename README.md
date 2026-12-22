# WemPos — Web Monitoring Performa Salesman

Aplikasi web full-stack responsif (**Laptop/Desktop & Smartphone**) untuk memantau performa penjualan **Month-to-Date (MTD)** tim **TO Retail (`121-TR`) & TO Grosir (`120-TG`) M245** berbasis data file `.txt` (**LBP**, **DMP**, dan **EDI AUDIT FLAG RADIUS**).

## Fitur Utama

### Autentikasi & RBAC
- **Salesman:** Login `Employee ID = Kode Sales` (mis. `739001`, `739011`, `739027`), `Password = Kode Sales`. Hanya melihat performa, outlet, retur, program berjalan, dan insentif miliknya sendiri.
- **Sales Supervisor:** Login `Employee ID = 148103` (bisa ditambah lewat env `SUPERVISOR_IDS`), `Password = 148103`. Akses penuh upload data, monitoring 11 tabel (`a–k`), pengaturan target, ketentuan insentif, kolom promo by Pcode, dan drop table program.

### Aturan Bisnis yang Diimplementasikan
- Fokus khusus **14 salesman TO/TOG (`120-TG` & `121-TR`)**.
- **Divisi 23 dikecualikan** dari semua kalkulasi & import.
- **OA:** `MAX(0, SUMIF(LBP!NoOutlet, DMP!KodeOutlet, LBP!HargaBruto))` — per outlet & per divisi (`5, 6, 8, 16`).
- **Kolom Promo OA Detail (`by Pcode`):** Default `OA TSJ` (`410868`), `OA MG Mercon` (`410826`), `OA Spagor` (`411074`), `OA Cino B2G1` (`411126`) — dapat diubah/ditambah dinamis oleh Supervisor melalui menu **Setting Kolom Promo (by Pcode)**.
- **EC:** `Distinct Count of Faktur` (`TRANSTYPE = F`) per week.
- **IPT:** `Count of Nama Produk / Distinct Count of Faktur` (`TRANSTYPE = F`) per week.
- **Retur:** `Sum of Harga Bruto` (`TRANSTYPE = R`), filter **Per Hari / Per Minggu**, format minus dalam kurung `(8,500)`, lengkap dengan **Grand Total**.
- **VIR (`Flag Final`):** `IF(TRIM(FLAG_RADIUS)="-", 0, IF(AND(VALUE(FLAG_RADIUS)=0, LEFT(TRIM(ALOR_REASON),1)="3"), 1, VALUE(FLAG_RADIUS)))`.
- **Excel-like Filter:** Setiap tabel mendukung pencarian global, sorting ASC/DESC, filter dropdown multi-nilai per kolom, ekspor CSV, dan horizontal scroll halus di HP.

---

## Menjalankan Secara Lokal

```bash
cd wempos-app
npm install
npm run dev
```

Buka `http://localhost:3000`. Saat `DATABASE_URL` kosong, aplikasi otomatis memakai penyimpanan lokal `.wempos-data/store.json` yang sudah di-seed dari data `.txt` awal.

---

## Deploy Online ke Vercel (dengan PostgreSQL)

Aplikasi ini sudah dirancang **Vercel-ready**:
- File `.txt` berukuran besar (`LBP.txt` 12.6 MB, `DMP` 18 MB) diparsing **di browser** dan dikirim dalam potongan kecil (`< 1.5 MB`), sehingga **bebas error 413 Payload Too Large** di Vercel Serverless.
- Mode **PostgreSQL** aktif otomatis begitu env `DATABASE_URL` / `POSTGRES_URL` diisi (kompatibel dengan **Neon**, **Supabase**, maupun **Vercel Postgres**). Tabel `wempos_sections` akan dibuat & di-seed otomatis pada kunjungan pertama!

### Langkah Deploy:
1. Push folder `wempos-app` ke repository GitHub baru (jangan ikutkan file `.txt` mentah).
2. Buat project di [Vercel](https://vercel.com), pilih repository tersebut.
3. Tambahkan database PostgreSQL (mis. **Neon Postgres** dari Vercel Marketplace atau **Supabase**), sehingga `DATABASE_URL` terpasang otomatis.
4. Set Environment Variables di **Vercel → Settings → Environment Variables**:
   - `DATABASE_URL` = connection string PostgreSQL
   - `SESSION_SECRET` = string acak yang kuat (minimal 32 karakter)
   - `SUPERVISOR_IDS` = `148103` (bisa dipisah koma jika lebih dari 1 NIK)
5. Klik **Deploy**. Aplikasi langsung online dan bisa diakses dari laptop maupun HP!
