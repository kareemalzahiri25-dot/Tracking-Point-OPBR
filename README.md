# Tracking Medal Warna OPBR

Aplikasi web mobile-first untuk mencatat skor push medal warna karakter One Piece Bounty Rush (OPBR), lengkap dengan target skor, kepingan medal (0–3), tag warna kustom, urutan manual (geser atau tombol Naik/Turun), dan editor foto karakter (crop, zoom, putar).

Dibangun menggunakan **React 19 + Vite + TypeScript + Tailwind CSS v4** dengan struktur folder **MVC (Model–View–Controller)**.

## Struktur Folder (MVC)

```text
tracking-medal-warna-opbr/
├── public/
│   └── icon.webp                       # Favicon aplikasi
├── src/
│   ├── assets/                         # 33 foto karakter bawaan & pemetaannya
│   │   ├── 01-gunko.jpg ... 33-cracker.jpg
│   │   └── photos.ts
│   ├── models/                         # Model: tipe data, seed, utilitas & penyimpanan
│   │   ├── character.model.ts
│   │   ├── tag.model.ts
│   │   ├── theme.model.ts
│   │   ├── seed.data.ts
│   │   └── storage.model.ts
│   ├── controllers/                    # Controller: logika bisnis & state hooks
│   │   ├── useCharactersController.ts
│   │   ├── useTagsController.ts
│   │   ├── useThemeController.ts
│   │   ├── usePhotoEditorController.ts
│   │   └── useToastController.ts
│   ├── views/                          # View: komponen UI React
│   │   ├── components/
│   │   │   ├── CharacterCardView.tsx
│   │   │   ├── CharacterFormView.tsx
│   │   │   ├── ColorPickerView.tsx
│   │   │   ├── EmptyStateView.tsx
│   │   │   ├── FilterBarView.tsx
│   │   │   ├── HeaderView.tsx
│   │   │   ├── ModalSheetView.tsx
│   │   │   ├── NumFieldView.tsx
│   │   │   ├── PhotoEditorModalView.tsx
│   │   │   ├── PiecesControlView.tsx
│   │   │   ├── SummaryStripView.tsx
│   │   │   ├── TagManagerView.tsx
│   │   │   ├── TagPickerView.tsx
│   │   │   └── ToastView.tsx
│   │   └── AppView.tsx
│   ├── styles/
│   │   └── theme.css                   # Token tema light/dark & Tailwind CSS
│   ├── main.tsx
│   └── vite-env.d.ts
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi & cek tipe:

```bash
npm run typecheck
npm run build
```

## Deploy ke Cloudflare Pages

1. Hubungkan repository GitHub ini ke **Cloudflare Pages**.
2. Gunakan konfigurasi build berikut:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Data tersimpan otomatis di `localStorage` browser pengguna (termasuk 33 karakter bawaan saat pertama kali dibuka).
