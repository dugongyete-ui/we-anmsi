# Script Render MP4 & Subtitle

Folder ini berisi script yang dipakai untuk merender animasi 3D **Jembatan yang Runtuh karena Lagu** langsung dari engine Three.js aplikasi menjadi file `.mp4` dengan subtitle Bahasa Indonesia tertanam (burned-in) dan file `.srt` terpisah.

## Alur Kerja Render

1. **Mode render tanpa UI (`?render=1&w=540&h=960`)**:
   Aplikasi membuka `StageViewport` dalam mode bersih dan mengekspos helper `window.__bridgeRender.renderFrameBase64(frame, quality)` (termasuk efek kilat putih di `f130–f133`).
2. **Optimasi CPU/Software WebGL (`cast.ts` & `world.ts`)**:
   - Ukuran kanvas sprite karakter diskalakan proporsional terhadap resolusi output.
   - Cache LRU persisten menyimpan sprite agar karakter yang berulang tidak digambar ulang tiap frame.
   - Mipmap pyramid dan anisotropy tinggi dimatikan otomatis hanya pada software WebGL (GPU asli tetap kualitas penuh).
   - Geometri jembatan yang tidak berubah tidak dihitung ulang setiap frame.
3. **Pengambilan frame bergerak secara batch (`scripts/render-mp4.mjs`)**:
   - Menggunakan **1 sesi `playwright-cli`** (aman untuk RAM 4 GB tanpa crash OOM).
   - Mengambil **8 frame per panggilan evaluasi** (`--batch=8`) untuk meminimalkan overhead IPC.
   - Default `--step=3` mengambil **675 frame unik (10 fps animasi nyata)** lalu dikemas ke MP4 **30 fps** agar gerak karakter tetap hidup tanpa efek ghosting.
   - Bersifat **resumable**: jika proses terhenti, jalankan ulang dan frame yang sudah ada otomatis dilewati.
4. **Konversi Subtitle SRT → ASS & Encoding FFmpeg**:
   - `scripts/generate-srt.mjs` membuat `public/renders/jembatan-runtuh-id.srt`.
   - `scripts/render-mp4.mjs` mengonversi `.srt` ke format `.ass` (`Noto Sans` Bold, putih dengan outline gelap di area bawah aman).
   - `ffmpeg` menggabungkan rangkaian frame + audio AAC 48 kHz + subtitle tertanam menjadi H.264 `yuv420p` (`+faststart`) dan memperbarui `public/renders/poster.jpg`.

## Prasyarat

- Node.js 20+
- `playwright-cli` tersedia di `PATH`
- `ffmpeg` dan `ffprobe` tersedia di `PATH`
- Dev server berjalan (`npm run dev`)

## Cara Menjalankan

```bash
# 1. Buat / perbarui file subtitle .srt
npm run render:srt

# 2. Render animasi bergerak penuh (default: 540x960, 10 fps animasi -> 30 fps MP4)
npm run render:mp4 -- --clean

# Contoh: render penuh 30 fps di komputer dengan GPU
node scripts/render-mp4.mjs --step=1 --width=1080 --height=1920 --out=public/renders/master-1080p.mp4

# Contoh: encode ulang tanpa render ulang browser (jika frame masih ada di .render-tmp/frames)
node scripts/render-mp4.mjs --encode-only --audio=audio.m4a --srt=public/renders/jembatan-runtuh-id.srt

# Contoh: render tanpa subtitle tertanam (clean master)
node scripts/render-mp4.mjs --no-sub --out=public/renders/clean.mp4
```

## Opsi CLI Utama (`scripts/render-mp4.mjs`)

| Opsi | Default | Keterangan |
|---|---|---|
| `--url` | `http://localhost:3000` | Alamat server aplikasi |
| `--width` / `--height` | `540` / `960` | Resolusi video vertikal |
| `--step` | `3` | Jarak antar frame sumber (`3` = 10 fps animasi, `1` = 30 fps penuh) |
| `--batch` | `8` | Jumlah frame per evaluasi browser |
| `--quality` | `0.84` | Kualitas JPEG frame sementara |
| `--audio` | _(auto dari MP4 lama)_ | Path file audio (`.m4a`, `.wav`, `.mp3`, `.aac`) |
| `--srt` | `public/renders/jembatan-runtuh-id.srt` | File subtitle untuk ditanam |
| `--no-sub` | `false` | Lewati subtitle tertanam |
| `--encode-only` | `false` | Langsung encode frame yang sudah ada |
| `--clean` | `false` | Hapus `.render-tmp/` setelah selesai |
