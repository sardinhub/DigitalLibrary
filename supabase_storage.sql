-- Skrip SQL untuk membuat Storage Bucket 'covers' di Supabase

-- 1. Membuat bucket publik bernama 'covers'
INSERT INTO storage.buckets (id, name, public)
VALUES ('covers', 'covers', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Mengizinkan publik untuk melihat gambar (SELECT)
CREATE POLICY "Izinkan publik melihat cover"
ON storage.objects FOR SELECT
USING ( bucket_id = 'covers' );

-- 3. Mengizinkan aplikasi (anon/public) untuk mengunggah gambar (INSERT)
CREATE POLICY "Izinkan upload cover baru"
ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'covers' );

-- 4. Mengizinkan aplikasi untuk mengupdate gambar (UPDATE)
CREATE POLICY "Izinkan update cover"
ON storage.objects FOR UPDATE
USING ( bucket_id = 'covers' );
