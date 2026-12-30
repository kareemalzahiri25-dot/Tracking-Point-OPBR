# Design System — Tracking Medal Warna OPBR

Panduan visual, tata letak, komponen, dan konvensi UI untuk `tracking-medal-warna-opbr` (React 19 + TypeScript + Vite + Tailwind CSS v4 + `lucide-react`).

Dokumen ini menjadi acuan tunggal saat meredesain halaman yang ada maupun saat menambahkan fitur/halaman baru di masa depan.

---

## 1. Prinsip Desain & Arsitektur Halaman

- **1 menu sidebar = 1 fitur/halaman utuh.** Saat ini ada **2 menu aktif** di navbar:
  1. **`Tracking Medal Warna`** *(beranda default saat aplikasi dibuka)*
  2. **`Set Medal`** *(kombinasi 3 medal beserta efek tag Pair 2/3 & Trio 3/3 otomatis)*
  Menu baru ditambahkan di sidebar hanya ketika fitur tersebut benar-benar dibuat.
- **Ringkas & langsung ke aksi.** Tanpa kartu KPI/Overview tambahan atau subjudul panjang di header — pengguna masuk langsung ke pencarian, filter, dan daftar tracking medal.
- **Konsisten untuk pengembangan lanjutan.** Semua halaman masa depan wajib memakai kerangka shell yang sama (canvas → floating shell → sidebar navy → topbar → area konten scrollable).
- **Tanpa dekorasi berlebihan.** Tanpa gradasi neon, tanpa blob/glow dekoratif, dan tanpa emoji sebagai ikon struktural. Seluruh ikon memakai `lucide-react`.
- **Berbasis token semantik.** Jangan menaruh kode hex mentah berulang kali di komponen; gunakan variabel CSS di `src/styles/theme.css`.

---

## 2. Kerangka Tata Letak (App Shell)

```text
+-------------------------------------------------------------------+
| Canvas (--bg: #F2F4F8 / Dark #060D1A)                             |
|  +-------------------------------------------------------------+  |
|  | Floating Shell (--surface, rounded 24/32px, border, shadow) |  |
|  |  +---------------+  +------------------------------------+  |  |
|  |  | Sidebar Navy  |  | Topbar (Judul | Tanggal | Aksi)    |  |  |
|  |  | (--sidebar)   |  +------------------------------------+  |  |
|  |  |               |  |                                    |  |  |
|  |  | - Brand/Logo  |  | Area Konten Scrollable             |  |  |
|  |  | - Nav Items   |  | (overflow-y-auto, padding 16-20px) |  |  |
|  |  |   (pill putih |  |                                    |  |  |
|  |  |    di kanan)  |  |                                    |  |  |
|  |  | - Footer:     |  |                                    |  |  |
|  |  |   Ciutkan     |  |                                    |  |  |
|  |  |   Mode Tema   |  |                                    |  |  |
|  |  +---------------+  +------------------------------------+  |  |
|  +-------------------------------------------------------------+  |
+-------------------------------------------------------------------+
```

### Dimensi & Responsivitas Shell
- **Container luar:** `p-2 sm:p-4`, tinggi viewport `h-screen` di desktop (`max-w-[1580px]`). Di mobile/layar sempit, shell tetap bebas horizontal overflow (`min-w-0`, `overflow-hidden`).
- **Floating shell:** `rounded-[24px] sm:rounded-[32px]`, padding `p-3 sm:p-4 lg:p-5`, gap antara sidebar dan konten `gap-3 sm:gap-5`.
- **Sidebar & Mobile Drawer:**
  - Mobile/tablet (`< lg`): **full-bleed** tanpa rel sidebar permanen; navigasi dibuka lewat tombol hamburger (`Menu`, `44×44px`) di topbar sebagai **slide-in drawer navy** (`w-[min(280px,82vw)]`) dengan tombol tutup (`X`), backdrop blur, dan dukungan `Escape`.
  - Desktop (`>= lg`): sidebar tetap `w-[238px]`, `rounded-[24px]`; dapat diciutkan manual ke `w-[68px]`.
  - Item navigasi aktif memakai **potongan pil menyatu ke kanan** (`rounded-l-full`, latar `--surface`, teks `--sidebar-active-text`, ikon `--accent`).
  - Bagian bawah sidebar (`border-t border-white/10`): tombol `Ciutkan Menu` (desktop) dan toggle `Mode Gelap / Mode Terang`.
- **Topbar:** satu baris bersih dengan `border-b border-[var(--border)]`:
  - Kiri: Judul halaman (`<h1>`) saja — singkat, jelas, tanpa subjudul panjang.
  - Kanan: Pill tanggal (`hidden xl:flex`), tombol aksi sekunder (mis. `Tag`), dan tombol aksi utama (`Tambah`).

---

## 3. Sistem Warna (Semantic Tokens)

### Mode Terang (Default)
| Token | Nilai | Penggunaan |
| :--- | :--- | :--- |
| `--bg` | `#F2F4F8` | Latar luar (canvas) di belakang shell |
| `--surface` | `#FFFFFF` | Floating shell, kartu utama, modal, pil nav aktif |
| `--surface2` | `#F8FAFC` | Input, kartu/chip non-aktif, area netral ringan |
| `--track` | `#E2E8F0` | Track kosong progress bar & pil kepingan `0–2` |
| `--text` | `#070224` | Teks utama, judul, angka penting |
| `--dim` | `#64748B` | Teks sekunder, label, hitungan hasil |
| `--border` | `#E2E8F0` | Garis tepi shell, kartu, divider header |
| `--border-hover` | `#CBD5E1` | Garis tepi saat hover |
| `--sidebar` | `#03204C` | Latar sidebar navigasi |
| `--sidebar-border` | `#082E68` | Border luar sidebar |
| `--sidebar-avatar` | `#0B2C63` | Latar lingkaran ikon brand di atas sidebar |
| `--sidebar-active-text` | `#03204C` | Teks item nav aktif (di atas pil putih) |
| `--accent` | `#0051FF` | Aksi utama, ikon nav aktif, progress bar, kepingan `1–2` |
| `--accent-soft` | `rgba(0, 81, 255, 0.08)` | Latar halus status aktif (mis. mode geser) |
| `--on-accent` | `#FFFFFF` | Teks/ikon di atas tombol `--accent` |
| `--craft` | `#B45309` | Teks status khusus **`Siap craft`** (`3/3` kepingan) |
| `--craft-fill` | `#D97706` | Border kiri, bar, dan pil kepingan `3/3` |
| `--craft-soft` | `rgba(245, 158, 11, 0.08)` | Latar kartu medal siap craft |
| `--danger` | `#B91C1C` | Aksi hapus & pesan error validasi |

### Mode Gelap (`[data-theme="dark"]` / `prefers-color-scheme: dark`)
| Token | Nilai |
| :--- | :--- |
| `--bg` | `#060D1A` |
| `--surface` | `#0B1528` (shell) / `#101E36` (kartu via `--card` bila dipisah) |
| `--surface2` | `#0C182D` |
| `--track` | `#23385D` |
| `--text` | `#F1F5F9` |
| `--dim` | `#94A3B8` |
| `--border` | `#1E3254` |
| `--border-hover` | `#335387` |
| `--sidebar` | `#031533` |
| `--sidebar-border` | `#102A54` |
| `--sidebar-avatar` | `#0B2552` |
| `--sidebar-active-text` | `#FFFFFF` |
| `--accent` | `#4F8CFF` |
| `--accent-soft` | `rgba(79, 140, 255, 0.14)` |
| `--craft` | `#FBBF24` |
| `--craft-fill` | `#F59E0B` |
| `--craft-soft` | `rgba(245, 158, 11, 0.12)` |
| `--danger` | `#F87171` |

### Preset Warna Tag (Dipertahankan dari `src/models/tag.model.ts`)
9 preset tetap dipakai untuk chip filter dan badge tag: `oranye` (`#c2410c`), `merah` (`#b91c1c`), `pink` (`#be185d`), `ungu` (`#6d28d9`), `biru` (`#1d4ed8`), `teal` (`#0f766e`), `hijau` (`#15803d`), `kuning` (`#eab308` dengan teks `#1a1200`), dan `abu` (`#475569`).

---

## 4. Tipografi & Skala Angka

- **Font stack:** `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` (cepat, tanpa dependensi CDN).
- **Angka tabular:** Gunakan class `.num` (`font-variant-numeric: tabular-nums`) pada semua skor, target, persentase, jumlah hasil, tanggal pendek, dan counter `0/3–3/3`.
- **Hierarki teks:**
  - Judul halaman (`h1`): `18px` mobile → `20px` tablet → `24px` desktop, `font-bold`, `tracking-tight`.
  - Judul kartu / karakter (`h3`): `14px–15px`, `font-bold`, `leading-snug`.
  - Teks isi / input: `14px–15px` (hindari `< 14px` pada input mobile agar tidak memicu auto-zoom).
  - Label sekunder / metadata / chip: `12px–13px`, `font-medium` atau `font-semibold`.
  - Minimum ukuran teks: `12px`. Hindari teks lebih kecil dari `11px` kecuali badge sangat padat.
- **Kontras:** Minimal `4.5:1` (WCAG 2.2 AA) untuk teks isi terhadap latarnya.

---

## 5. Grid, Spasi & Radius

- **Ritme spasi 4px / 8px:** Gunakan kelipatan standar (`4, 8, 12, 16, 20, 24, 32px`). Hindari nilai acak.
- **Border radius:**
  - Shell luar: `24px` (mobile) / `32px` (desktop).
  - Sidebar: `18px` (mobile) / `24px` (desktop).
  - Kartu konten & panel filter: `16px` (`rounded-2xl`).
  - Input, select, tombol topbar: `12px` (`rounded-xl`).
  - Chip filter, badge tag, pil kepingan, tombol modal: `rounded-full`.
- **Grid kartu Tracking Medal:**
  - `< xl`: 1 kolom (`grid-cols-1 gap-3`).
  - `>= xl`: 2 kolom (`xl:grid-cols-2 gap-4`).

---

## 6. Spesifikasi Komponen Utama (`Tracking Medal Warna`)

1. **Panel Filter & Pencarian** (`FilterBarView`)
   - Berada di dalam satu kartu `--surface` dengan `border` dan `rounded-2xl`.
   - Baris 1: Input pencarian fleksibel + `<select>` sortir (`Manual`, `Siap craft dulu`, `Progres tertinggi`, `Nama A–Z`) + tombol `Geser` (mode reorder).
   - Baris 2: Deretan chip horizontal scrollable di mobile (`no-scrollbar`) dan `flex-wrap` di desktop:
     - Filter status: `Semua`, `Siap craft`, `Sedang push`, `Target tercapai`, `Tanpa tag`.
     - Filter tag warna buatan pengguna dengan indikator titik warna.
2. **Kartu Medal / Karakter** (`CharacterCardView`)
   - Avatar `56×56px`: ikon medal bulat memakai `object-contain` tanpa border kotak; foto karakter memakai `rounded-xl object-cover border`.
   - Bagian atas: nama karakter, teks `skor / target`, progress bar (`6px`, `--accent` atau `--craft-fill` saat `3/3`), dan deretan badge tag.
   - Bagian bawah (dipisah `border-t`): teks sisa skor / status `Target tercapai` di kiri, kontrol **kepingan `0–3`** (`PiecesControlView`) di kanan.
   - Status **`Siap craft` (`3/3` kepingan):** latar `--craft-soft`, border `--craft-border`, aksen border kiri `4px`, badge pil `Siap craft`.
3. **Modal Sheet** (`ModalSheetView`)
   - Dipakai untuk **`Atur tag`**, **`Tambah karakter`**, **`Edit karakter`**, dan **`Edit foto / Galeri medal`**.
   - Backdrop blur gelap lembut (`rgba(3, 18, 44, 0.52)`), kartu `rounded-2xl`, mendukung tutup via tombol `Escape` dan klik backdrop.
4. **Toast Notifikasi** (`ToastView`)
   - Posisi kanan bawah (hormati `safe-area-inset-bottom`), latar `#03204C` teks putih, durasi singkat ~2.3 detik, `aria-live="polite"`.

---

## 7. Status Wajib & Aksesibilitas

Setiap komponen interaktif wajib mendukung:
- **Touch target minimum:** `44×44px` (`min-h-11`) untuk tombol, chip, select, input, dan tiap segmen pil kepingan `1/2/3`.
- **Hover, active & focus:** `hover` subtle, `active:opacity-75`, dan `:focus-visible` ring `2px solid var(--accent)` dengan `outline-offset: 2px`.
- **Empty state:** Tampilan jelas dengan deskripsi dan tombol CTA (`Tampilkan Semua` / `Tambah karakter`) saat data kosong atau filter tidak menemukan hasil.
- **Error state:** Pesan error kontekstual dengan `role="alert"` tepat di bawah field terkait (bukan hanya toast).
- **Disabled state:** `opacity-40`–`50` dan `pointer-events` nonaktif saat proses simpan/upload berjalan atau saat urutan berada di ujung (`Naik`/`Turun`).
- **Motion:** Hormati `prefers-reduced-motion: reduce`.

---

## 8. Konvensi Struktur File untuk Implementasi & Fitur Baru

Ikuti pola MVC ringan yang sudah dipakai di `src/`:
- `src/styles/theme.css` — Definisi seluruh token warna terang/gelap, utilitas `.num`, `.no-scrollbar`, dan aturan aksesibilitas dasar.
- `src/models/` — Tipe data, konstanta, validasi, serta fungsi murni (`character.model.ts`, `tag.model.ts`, `medalCatalog.model.ts`, `theme.model.ts`).
- `src/controllers/` — Custom hooks pengelola state & `localStorage`.
- `src/views/components/` — Komponen UI presentasional (`AppShellView`, `SidebarView`, `TopbarView`, `FilterBarView`, `CharacterCardView`, `PiecesControlView`, `ModalSheetView`, dll.).
- Saat menambah fitur baru di masa depan (mis. **Katalog Medal** atau **Set Builder**), cukup:
  1. Tambah 1 item navigasi baru di `SidebarView`.
  2. Tambah 1 view halaman baru di `src/views/pages/`.
  3. Pertahankan token warna, radius, tipografi, dan pola topbar yang sama tanpa mengubah halaman `Tracking Medal Warna`.
