# Data Plan

## Context provenance
- `Saya ingin anda buat versi web agar saya bisa catat lewat hp. Apakah anda bisa membuatkan web yang bisa menyimpan catatn untuk saya tracking itu dan buatkan disampingnya ada foto tiap medal` (verbatim request; web tracker mobile dengan foto di samping tiap karakter)
- `Gunakan data nyata yang sudah disiapkan, jangan buat karakter contoh/dummy` (handoff parent; data 33 karakter dari screenshot user sendiri)
- `Power awal BUKAN score medal: score/rank/target awal kosong, jangan diisi angka power.` (handoff parent; kolom tracking mulai kosong)

## Tested sources
### data-karakter.json + foto-karakter/ (milik user)
**Used by**: seedCharacters (sekali, idempoten), foto diimpor sebagai aset client
**Test command**: `python3 -c "import json; d=json.load(open('/home/hatch/workspace/your_files/opbr-medal-warna/data-karakter.json')); print(len(d))"` + `ls foto-karakter/` + `gm identify`
**Sample output**: 33 karakter; Gunko Defender Dark power 11111 boost 3 remaining 19977 … Cracker Attacker Blue 1918; role {Attacker, Defender, Runner}, elemen {Blue, Dark, Green, Red}; boost null untuk no 19–33 (tidak terbaca, ditampilkan —); 33 file JPG 450x390 (01-gunko.jpg … 33-cracker.jpg)
**Processing**: urutan & angka persis JSON (power terbesar→terkecil); nama bertanda (?) tampil apa adanya dan bisa diedit; foto disalin ke client/src/assets/ dan diimpor per nomor karakter; score/rank/target/status/catatan mulai kosong/Belum, diisi user dan tersimpan di DB.

## Long-term data behavior
- **Refresh policy**: tidak ada refresh eksternal; data hanya berubah dari input user (edit karakter, log sesi, impor cadangan).
- **Growth**: 33 karakter tetap dari seed; log sesi bertambah per sesi push user.
- **Ordering**: default power terbesar; opsi selisih terkecil, rank terbaik, terakhir update.
- **Time semantics**: terakhir update = instans simpan, ditampilkan lokal viewer (WIB); tanggal log sesi = tanggal yang dipilih user.

## Rejected approaches
- **Tried**: gambar karakter dari internet
  **Why rejected**: user/handoff mewajibkan foto potongan screenshot sendiri; jangan diganti gambar internet/ikon generik.
- **Tried**: mengisi score awal dari power
  **Why rejected**: power bukan score medal; score/rank/target mulai kosong.

## Revisi sederhana (2026-12-20)
- User: `Buatkan sederhana saja nama, target score, score, kepingan (dsini kan medal warna didapatkan per keping dan untuk craft perlu 3 keping, jadi buat 1x/2x) dan bisa tambah atau hapus atau edit.`
- UI kini hanya: foto, nama, target score, score, sisa score otomatis, kepingan 0x/1x/2x/3x (3x = Siap craft, diketuk langsung di kartu). Tambah/edit/hapus karakter, foto opsional unggah dari HP (disimpan sebagai blob, diperkecil maks 600px), tanpa foto tampil inisial.
- Data lama dipertahankan: 33 karakter + foto potongan screenshot, urutan tetap, score/target lama apa adanya, kepingan awal 0x (kolom baru `pieces` default 0, `photo_blob_key` untuk foto unggahan). Kolom lama (role/elemen/power/dll) tidak ditampilkan lagi tapi tidak dihapus dari DB.

## Urutan manual + tag (2026-12-20)
- User: `Tambahkan fitur untuk atur memindahkan urutan dan filter dengan tag jadi nanti saya bisa atur tag (seperti menambah, hapus, edit). Dan bisa menambahkan atau memindahkan medal dengan tagnya`
- Urutan manual tersimpan di kolom baru `characters.sort_order`; migrasi 0004 mengisi awal dari urutan tampil lama (power terbesar, lalu id). Mode "Urutkan": pegangan geser (pointer drag) + tombol Naik/Turun; reorder hanya menukar nilai sort_order di antara kartu yang sedang tampil, kartu tersembunyi (filter tag/pencarian) tidak berubah posisinya.
- Tag bebas buatan user: tabel `tags` (nama unik abaikan huruf besar-kecil, warna dari palet 9 warna) + `character_tags` (satu medal banyak tag). Kelola dari panel "Atur tag" (tambah/edit nama+warna/hapus dengan konfirmasi; hapus tag hanya melepas tag dari medal). Filter chip geser: Semua / Tanpa tag / tiap tag + jumlah, bekerja bersama pencarian nama. Form tambah/edit menyertakan pilihan tag + buat tag baru langsung; tambah saat filter tag aktif otomatis mencentang tag itu.
- Awalnya tidak ada tag (tidak ada tag contoh di produksi); petunjuk membuat tag pertama tampil saat daftar tag kosong. Data 33 karakter, foto, score/target, kepingan dipertahankan apa adanya.

## Redesain minimalis (2026-12-20)
- User: `Oke sudah bagsu tapi saya ingin dibuatkan lebih minimalis` — redesain visual saja, tanpa mengurangi fitur dan tanpa mengubah data (33 karakter, urutan, score/target kosong, kepingan 0, tag "B2" oranye belum terpasang dipertahankan persis).
- Daftar satu kolom baris tipis dipisah garis halus (bukan kartu), latar polos netral terang/gelap mengikuti sistem, satu aksen oranye, font sistem.
- Header ramping: judul kecil + Tambah/Urutkan/Tag, pencarian garis bawah, chip filter kecil (hanya aktif menonjol).
- Baris: foto kecil membulat, nama, satu baris kecil score/target + sisa, tag mungil (titik warna + nama), kepingan 0x–3x segmented mungil di bawah nama (target sentuh tetap 44px), Siap craft teks kecil hijau.
- Ketuk baris untuk edit; hapus medal di dalam form edit dengan konfirmasi. Mode Urutkan menampilkan pegangan geser + Naik/Turun hanya saat aktif.
- Form tambah/edit & panel Atur tag: field garis bawah, label kecil, tombol seperlunya. Teks petunjuk panjang dihilangkan.

## Edit foto (2026-12-20)
- User: `Tambahkan untuk edit foto` — ketuk foto di baris (tanda pensil mungil) langsung membuka editor foto medal itu tanpa membuka form edit; form edit juga punya pratinjau + tombol "Ubah foto" ke editor yang sama. Tampilan baris tipis minimalis dipertahankan, thumbnail jadi persegi 52px.
- Editor: pilih dari galeri / ambil dari kamera, potong persegi (geser jari, zoom slider + cubit, putar 90°), hasil 600x600 JPEG disimpan sebagai blob (`photo_blob_key`) menimpa foto bawaan; foto custom bisa diganti atau dipotong ulang dari foto yang sedang dipakai. File bukan gambar / >25 MB ditolak dengan pesan jelas; hasil potongan kecil sehingga unggahan HP besar tidak gagal.
- Kolom baru migrasi 0005: `photo_hidden` (hapus foto = tampil inisial, termasuk menyembunyikan foto bawaan) dan `has_default_photo` (33 karakter awal id 1-33). "Kembalikan foto awal" melepas foto custom dan menampilkan lagi foto bawaan screenshot; medal tambahan tanpa foto bawaan: tambah foto / hapus foto kembali inisial.
- Data tidak diubah: 33 karakter urutan sekarang, score/target kosong, kepingan 0, tag B2 oranye tetap.

## Perapihan UI dengan skill frontend-design (2026-12-20)
- User: `Sudah bagus cuma saya ingin anda menginstall repo skill design agar tidak ai slop lalu gunakan skill itu untuk memperbaiki nya` (+ sebelumnya `rapihkan lagi ui`). Skill `frontend-design` dari repo resmi anthropics/skills sudah terinstall di `~/workspace/custom-skills/frontend_design/` dan dibaca sebelum redesain; tidak ada install ulang di build ini.
- Perbaikan visual saja, fitur dan data dipertahankan persis (33 karakter urutan sekarang, score/target kosong, kepingan 0, tag B2 oranye).
- Satu elemen khas: kepingan sebagai 3 segmen yang terisi bertahap menuju craft (ketuk segmen mengisi sampai segmen itu, ketuk segmen terisi terakhir mengurangi satu; 3 terisi = "Siap craft" amber), kolom kanan tetap dalam grid foto | nama+meta | kepingan, target ketuk 40x44px.
- Palet token terbatas: latar netral sejuk, tinta gelap kehijauan, satu aksen hijau laut dalam, amber hanya Siap craft; mode gelap setara. Tanpa gradasi, bayangan kartu, label ALL-CAPS/eyebrow, atau animasi masuk per baris; gerak hanya menjawab aksi, reduced-motion dihormati, fokus keyboard terlihat.
- Header: Tambah aksi utama (pill aksen), Urutkan/Tag sekunder; pencarian dan input form berkotak tenang; panel form/Atur tag permukaan putih; score kosong terbaca "Belum ada score", angka tabular.

## Audit UI/UX Pro Max (2026-12-20)
- User: `Coba pasang skill ui/ux max baru implementasi karena ada yang kurang dan anda belum sadar` — skill nextlevelbuilder/ui-ux-pro-max-skill v2.13.0 terinstall di `~/workspace/custom-skills/ui_ux_pro_max/`; pencariannya (Minimalism & Swiss, teal + aksen oranye seperlunya; pola landing ditolak) + query ux target sentuh/header lengket/keadaan kosong dipakai sebagai checklist audit. Perbaikan UX saja, fitur dan data persis (33 karakter, score/target kosong, kepingan 0, tag B2 oranye).
- Kekurangan yang ditemukan & diperbaiki: desktop/tablet hanya kolom sempit (kini lebar konten bertingkat, daftar 2 kolom di ≥1024px dengan urutan baca kiri-ke-kanan, geser urutan sadar grid, form/panel dibatasi max-w-xl); chip filter 40px, segmen kepingan 40px rapat, pemilih warna 36px, pegangan geser 36px, tombol tutup ~24px (semua target ≥44px, jarak antar target ≥8px); input menghapus outline fokus (dikembalikan), galat tampil sebagai pesan sukses hijau (kini toast bawah sukses/galat berbeda + hilang sendiri, ubah kepingan & urutan memberi konfirmasi), loading hanya teks (kini skeleton seukuran baris asli + aria-busy), keadaan kosong tanpa aksi (kini tombol Hapus pencarian/Lihat semua), pencarian tanpa tombol bersihkan (ditambah, hitungan tampil/total tetap di judul + aria-live), teks putih tag oranye/teal/hijau kontras <4.5:1 (warna tag digelapkan, semua ≥5:1), divider/track nyaris tak terlihat di terang-gelap (dipertegas), header tidak lengket untuk daftar 33 (kini lengket + safe-area + scroll-padding agar fokus tak tertutup, panel yang dibuka digulir ke tampilan), galat nama jauh dari field (kini di bawah field + aria-invalid/describedby), editor foto tidak memindahkan fokus (kini fokus ke dialog dan kembali ke pemicu), caption kepingan 11px (kini 12px), segmen mengumumkan keadaan terpilih ke pembaca layar, pressed state cepat tanpa geser layout, reduced-motion tetap dihormati.
