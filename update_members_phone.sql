-- Menambahkan kolom phone ke tabel members
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS phone VARCHAR(20);

-- Update data mock yang sudah ada agar memiliki format nomor (hanya opsional)
UPDATE public.members SET phone = '628123456789' WHERE member_code = 'M-001' AND phone IS NULL;
UPDATE public.members SET phone = '628987654321' WHERE member_code = 'M-002' AND phone IS NULL;
