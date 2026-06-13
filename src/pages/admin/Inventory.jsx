import React, { useState, useEffect } from 'react';
import { BookPlus, Library, Check, X, Database, ImageIcon, Search, Edit2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import { supabase } from '../../config/supabase';
import './AdminForms.css'; // Shared CSS for admin forms

const compressImage = async (file, maxSizeMB = 1) => {
  const fileSizeMB = file.size / 1024 / 1024;
  if (fileSizeMB <= maxSizeMB) return file;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 1200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Canvas is empty'));
              return;
            }
            const compressedFile = new File([blob], file.name, {
              type: 'image/jpeg',
              lastModified: Date.now()
            });
            resolve(compressedFile);
          },
          'image/jpeg',
          0.8 // compress quality
        );
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

const Inventory = () => {
  const initialForm = {
    book_code: '', title: '', author: '', isbn: '', publisher: '',
    publish_year: '', type: 'Physical', category: '', shelf_location: '',
    total_stock: 1, cover_url: ''
  };

  const [formData, setFormData] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState('');

  const [coverFile, setCoverFile] = useState(null);

  // Data State
  const [books, setBooks] = useState([]);
  const [fetching, setFetching] = useState(true);
  
  // Search & Pagination State
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 10;

  // Edit State
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editOriginalStock, setEditOriginalStock] = useState({ total: 0, available: 0 });

  // Image Zoom Modal State
  const [zoomedImage, setZoomedImage] = useState(null);

  const fetchBooks = async (page = 1, search = '') => {
    setFetching(true);
    try {
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase
        .from('books')
        .select('*', { count: 'exact' });

      if (search) {
        query = query.or(`title.ilike.%${search}%,author.ilike.%${search}%,book_code.ilike.%${search}%`);
      }

      const { data, count, error } = await query
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) throw error;
      setBooks(data || []);
      setTotalItems(count || 0);
    } catch (err) {
      console.error('Error fetching books:', err);
    } finally {
      setFetching(false);
    }
  };

  // Trigger search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentPage !== 1) {
        setCurrentPage(1); // akan memicu useEffect untuk currentPage
      } else {
        fetchBooks(1, searchTerm);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Trigger page change
  useEffect(() => {
    fetchBooks(currentPage, searchTerm);
  }, [currentPage]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditClick = (book) => {
    setEditMode(true);
    setEditId(book.id);
    setEditOriginalStock({ total: book.total_stock, available: book.available_stock });
    setFormData({
      book_code: book.book_code,
      title: book.title,
      author: book.author,
      isbn: book.isbn || '',
      publisher: book.publisher || '',
      publish_year: book.publish_year || '',
      type: book.type,
      category: book.category || '',
      shelf_location: book.shelf_location || '',
      total_stock: book.total_stock,
      cover_url: book.cover_url || ''
    });
    setCoverFile(null);
    setNotification('');
    window.scrollTo({ top: 0, behavior: 'smooth' }); // Scroll to top to see form
  };

  const cancelEdit = () => {
    setEditMode(false);
    setEditId(null);
    setFormData(initialForm);
    setCoverFile(null);
    setNotification('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setNotification('');

    try {
      let finalCoverUrl = formData.cover_url || null;

      // Jika ada file yang dipilih untuk diupload
      if (coverFile) {
        setNotification('Mengkompresi dan mengunggah foto sampul...');
        
        // Kompresi otomatis jika file > 1MB
        const finalFile = await compressImage(coverFile, 1);
        
        const fileExt = finalFile.name.split('.').pop() || 'jpg';
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('covers')
          .upload(filePath, finalFile, {
             cacheControl: '3600',
             upsert: false
          });

        if (uploadError) throw new Error(`Gagal mengunggah gambar: ${uploadError.message}. Pastikan bucket 'covers' sudah dibuat di Supabase.`);

        // Ambil Public URL
        const { data: publicUrlData } = supabase.storage
          .from('covers')
          .getPublicUrl(filePath);

        finalCoverUrl = publicUrlData.publicUrl;
      }

      const payload = {
        book_code: formData.book_code.toUpperCase(),
        title: formData.title,
        author: formData.author,
        isbn: formData.isbn || null,
        publisher: formData.publisher || null,
        publish_year: formData.publish_year ? parseInt(formData.publish_year, 10) : null,
        type: formData.type,
        category: formData.category || null,
        shelf_location: formData.type === 'Physical' ? formData.shelf_location : null,
        total_stock: parseInt(formData.total_stock, 10),
        cover_url: finalCoverUrl
      };

      if (editMode) {
        // Calculate new available stock if total stock was changed
        const stockDifference = payload.total_stock - editOriginalStock.total;
        payload.available_stock = editOriginalStock.available + stockDifference;

        const { error } = await supabase
          .from('books')
          .update(payload)
          .eq('id', editId);

        if (error) {
           if (error.code === '23505' && error.message.includes('books_book_code_key')) {
             throw new Error('Kode Buku tersebut sudah terdaftar. Silakan gunakan kode lain.');
           }
           throw error;
        }
        setNotification('Sukses: Data buku berhasil diperbarui.');
        cancelEdit();
      } else {
        payload.available_stock = payload.total_stock; // For new book, available = total

        const { error } = await supabase
          .from('books')
          .insert([payload]);

        if (error) {
          if (error.code === '23505' && error.message.includes('books_book_code_key')) {
            throw new Error('Kode Buku tersebut sudah terdaftar. Silakan gunakan kode lain.');
          }
          throw error;
        }
        setNotification('Sukses: Buku baru berhasil ditambahkan ke inventaris.');
        setFormData(initialForm);
        setCoverFile(null);
      }

      fetchBooks(currentPage, searchTerm); // Refresh list
    } catch (err) {
      console.error(err);
      setNotification(err.message || (editMode ? 'Gagal memperbarui buku.' : 'Gagal mendaftarkan buku.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container admin-page animate-fade-in">
      <header className="admin-header" style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
        <div>
          <h1>Inventaris Buku</h1>
          <p>Kelola koleksi buku fisik maupun e-book perpustakaan.</p>
        </div>
        <div className="database-badge">
          <Database size={16} /> Live Database
        </div>
      </header>

      {notification && (
        <div className={`notification-banner ${notification.startsWith('Sukses') ? 'success' : 'error'}`}>
          {notification.startsWith('Sukses') ? <Check size={20} /> : <X size={20} />}
          <span>{notification}</span>
        </div>
      )}

      <div className="admin-layout-grid">
        {/* Formulir */}
        <div className="card p-6 form-card" style={editMode ? { border: '2px solid var(--primary-color)' } : {}}>
          <div className="form-header">
            {editMode ? <Edit2 size={24} className="icon-accent" /> : <BookPlus size={24} className="icon-accent" />}
            <h2>{editMode ? 'Edit Data Buku' : 'Pendaftaran Buku Baru'}</h2>
          </div>

          <form onSubmit={handleSubmit} className="admin-form">
            <div className="form-row">
              <div className="form-group half">
                <label htmlFor="book_code">Kode Buku *</label>
                <input type="text" id="book_code" name="book_code" value={formData.book_code} onChange={handleChange} placeholder="Contoh: B-001" required />
              </div>
              <div className="form-group half">
                <label htmlFor="type">Format Buku *</label>
                <select id="type" name="type" value={formData.type} onChange={handleChange} required>
                  <option value="Physical">Buku Fisik</option>
                  <option value="E-book">E-book</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="title">Judul Buku *</label>
              <input type="text" id="title" name="title" value={formData.title} onChange={handleChange} placeholder="Masukkan judul buku" required />
            </div>

            <div className="form-row">
              <div className="form-group half">
                <label htmlFor="author">Penulis *</label>
                <input type="text" id="author" name="author" value={formData.author} onChange={handleChange} placeholder="Nama penulis" required />
              </div>
              <div className="form-group half">
                <label htmlFor="total_stock">Total Stok *</label>
                <input type="number" id="total_stock" name="total_stock" value={formData.total_stock} onChange={handleChange} min="1" required />
              </div>
            </div>

            {formData.type === 'Physical' && (
              <div className="form-group">
                <label htmlFor="shelf_location">Lokasi Rak</label>
                <input type="text" id="shelf_location" name="shelf_location" value={formData.shelf_location} onChange={handleChange} placeholder="Contoh: Lorong A - Rak 02" />
              </div>
            )}

            <div className="form-group" style={{ backgroundColor: '#F8FAFC', padding: '1rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <label>Foto Sampul Buku (Pilih salah satu)</label>
              
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="cover_file" style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>1. Upload dari Komputer:</label>
                <input 
                  type="file" 
                  id="cover_file" 
                  accept="image/*"
                  onChange={(e) => setCoverFile(e.target.files[0])}
                  style={{ width: '100%', padding: '0.5rem', border: '1px dashed #CBD5E1', borderRadius: '4px', backgroundColor: 'white' }}
                />
                {coverFile && <small className="text-success" style={{color: 'green'}}>✓ File {coverFile.name} dipilih</small>}
              </div>

              <div>
                <label htmlFor="cover_url" style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>2. ATAU Paste URL Gambar (Opsional):</label>
                <input 
                  type="url" 
                  id="cover_url" 
                  name="cover_url" 
                  value={formData.cover_url} 
                  onChange={handleChange} 
                  placeholder="https://contoh.com/gambar.jpg" 
                  disabled={coverFile !== null}
                />
                <small className="text-muted" style={{fontSize: '0.8rem', marginTop: '0.25rem', display: 'block', lineHeight: '1.4'}}>
                  Jika Anda memilih file dari komputer, kolom URL ini akan diabaikan.
                </small>
              </div>
            </div>

            <div className="form-actions" style={{ gap: '1rem' }}>
              {editMode && (
                <Button type="button" variant="secondary" onClick={cancelEdit} disabled={loading}>
                  Batal
                </Button>
              )}
              <Button type="submit" variant="primary" disabled={loading}>
                {loading ? 'Menyimpan...' : (editMode ? 'Update Data Buku' : 'Simpan Data Buku')}
              </Button>
            </div>
          </form>
        </div>

        {/* Tabel Data */}
        <div className="card p-6 data-card">
          <div className="form-header" style={{flexDirection: 'column', alignItems: 'flex-start', gap: '1rem'}}>
            <div style={{display:'flex', alignItems:'center', gap:'0.75rem', width: '100%'}}>
              <Library size={24} className="icon-accent" style={{color: 'var(--secondary-color)'}} />
              <h2>Daftar Koleksi</h2>
            </div>
            {/* Search Input */}
            <div className="search-bar-wrapper" style={{width: '100%', position: 'relative'}}>
              <Search size={18} style={{position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8'}} />
              <input 
                type="text" 
                placeholder="Cari judul, penulis, atau kode buku..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%', padding: '0.6rem 1rem 0.6rem 2.5rem', 
                  border: '1px solid #CBD5E1', borderRadius: 'var(--radius-md)', 
                  outline: 'none'
                }}
              />
            </div>
          </div>
          
          <div className="table-responsive">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Judul & Penulis</th>
                  <th>Format</th>
                  <th>Stok</th>
                  <th>Sampul</th>
                </tr>
              </thead>
              <tbody>
                {fetching ? (
                  <tr><td colSpan="5" className="text-center text-muted">Memuat data...</td></tr>
                ) : books.length > 0 ? (
                  books.map(b => (
                    <tr key={b.id}>
                      <td><span className="code-badge">{b.book_code}</span></td>
                      <td>
                        <strong 
                          className="clickable-title" 
                          onClick={() => handleEditClick(b)}
                          title="Klik untuk mengedit"
                        >
                          {b.title}
                        </strong>
                        <div className="text-small text-muted">{b.author}</div>
                      </td>
                      <td>
                        <span className={`status-badge ${b.type === 'E-book' ? 'ebook' : 'physical'}`}>
                          {b.type === 'Physical' ? 'Fisik' : 'Digital'}
                        </span>
                      </td>
                      <td>{b.available_stock} / {b.total_stock}</td>
                      <td>
                        {b.cover_url ? (
                          <img 
                            src={b.cover_url} 
                            alt="Sampul" 
                            className="table-thumbnail" 
                            onClick={() => setZoomedImage(b.cover_url)}
                            title="Klik untuk memperbesar"
                          />
                        ) : (
                          <div className="table-thumbnail-placeholder" title="Tidak ada sampul">
                            <ImageIcon size={20} color="#94A3B8" />
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="5" className="text-center text-muted">Buku tidak ditemukan.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination Controls */}
          {totalItems > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', borderTop: '1px solid #E2E8F0', paddingTop: '1rem' }}>
              <span className="text-small text-muted">
                Menampilkan {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, totalItems)} dari total {totalItems} buku
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button 
                  variant="secondary" 
                  disabled={currentPage === 1 || fetching}
                  onClick={() => setCurrentPage(p => p - 1)}
                  style={{ padding: '0.4rem 1rem', fontSize: '0.9rem' }}
                >
                  Sebelumnya
                </Button>
                <Button 
                  variant="secondary" 
                  disabled={currentPage * pageSize >= totalItems || fetching}
                  onClick={() => setCurrentPage(p => p + 1)}
                  style={{ padding: '0.4rem 1rem', fontSize: '0.9rem' }}
                >
                  Selanjutnya
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Image Zoom Modal */}
      {zoomedImage && (
        <div className="image-zoom-modal" onClick={() => setZoomedImage(null)}>
          <div className="image-zoom-content" onClick={e => e.stopPropagation()}>
            <button className="close-modal-btn" onClick={() => setZoomedImage(null)}>
              <X size={24} />
            </button>
            <img src={zoomedImage} alt="Sampul Buku Diperbesar" />
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
