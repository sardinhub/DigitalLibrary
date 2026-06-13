-- Schema Database untuk Aplikasi Digital Library (Supabase)

-- 1. Tabel Members (Anggota Perpustakaan)
CREATE TABLE public.members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    member_code VARCHAR(20) UNIQUE NOT NULL, -- Contoh: M-001
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    status VARCHAR(20) DEFAULT 'Active', -- 'Active', 'Suspended'
    max_borrows INTEGER DEFAULT 3,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Tabel Books (Katalog Buku)
CREATE TABLE public.books (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    book_code VARCHAR(20) UNIQUE NOT NULL, -- Contoh: B-101
    title VARCHAR(255) NOT NULL,
    author VARCHAR(150) NOT NULL,
    isbn VARCHAR(50),
    publisher VARCHAR(100),
    publish_year INTEGER,
    type VARCHAR(20) NOT NULL, -- 'Physical', 'E-book'
    category VARCHAR(50),
    synopsis TEXT,
    cover_url TEXT,
    shelf_location VARCHAR(50),
    total_stock INTEGER DEFAULT 1,
    available_stock INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Tabel Borrows (Sirkulasi / Peminjaman)
CREATE TABLE public.borrows (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    member_id UUID REFERENCES public.members(id) ON DELETE CASCADE,
    book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
    borrow_date DATE DEFAULT CURRENT_DATE NOT NULL,
    due_date DATE NOT NULL,
    return_date DATE,
    status VARCHAR(20) DEFAULT 'borrowed', -- 'borrowed', 'returned', 'late'
    fine_amount INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Mengaktifkan Row Level Security (RLS)
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.borrows ENABLE ROW LEVEL SECURITY;

-- Kebijakan Akses (Policies) - Untuk tahap MVP/Development, kita buat publik bisa read/write
-- Peringatan: Untuk produksi, sesuaikan policy ini agar hanya Admin yang bisa mengubah data
CREATE POLICY "Enable read access for all users" ON public.books FOR SELECT USING (true);
CREATE POLICY "Enable all access for all users" ON public.books FOR ALL USING (true);

CREATE POLICY "Enable read access for all users" ON public.members FOR SELECT USING (true);
CREATE POLICY "Enable all access for all users" ON public.members FOR ALL USING (true);

CREATE POLICY "Enable read access for all users" ON public.borrows FOR SELECT USING (true);
CREATE POLICY "Enable all access for all users" ON public.borrows FOR ALL USING (true);

-- Insert Data Dummy untuk Testing (Meniru Mock Data sebelumnya)
INSERT INTO public.members (member_code, name, email, max_borrows) VALUES
('M-001', 'Budi Santoso', 'budi@example.com', 3),
('M-002', 'Siti Aminah', 'siti@example.com', 3);

INSERT INTO public.books (book_code, title, author, type, shelf_location, total_stock, available_stock, cover_url) VALUES
('B-101', 'The Design of Everyday Things', 'Don Norman', 'Physical', 'A1-02', 5, 5, 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=300'),
('B-102', 'Clean Code', 'Robert C. Martin', 'Physical', 'B3-15', 3, 3, 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&q=80&w=300'),
('B-201', 'Thinking, Fast and Slow', 'Daniel Kahneman', 'E-book', NULL, 999, 999, 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80&w=300');
