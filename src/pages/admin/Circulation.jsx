import React, { useState } from 'react';
import { QrCode, User, Book, Check, X, Database } from 'lucide-react';
import Button from '../../components/ui/Button';
import { supabase } from '../../config/supabase';
import './Circulation.css';

const Circulation = () => {
  const [activeTab, setActiveTab] = useState('peminjaman');
  
  // Peminjaman State
  const [memberIdInput, setMemberIdInput] = useState('');
  const [bookIdInput, setBookIdInput] = useState('');
  const [activeMember, setActiveMember] = useState(null);
  const [activeBook, setActiveBook] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Pengembalian State
  const [returnBookIdInput, setReturnBookIdInput] = useState('');
  const [returnInfo, setReturnInfo] = useState(null);

  const [notification, setNotification] = useState('');

  // --- Handlers for Peminjaman ---
  const handleScanMember = async () => {
    setLoading(true);
    setNotification('');
    try {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('member_code', memberIdInput.toUpperCase())
        .single();
        
      if (error || !data) {
        throw new Error('Anggota tidak ditemukan di database.');
      }
      
      // Calculate active borrows
      const { count } = await supabase
        .from('borrows')
        .select('*', { count: 'exact' })
        .eq('member_id', data.id)
        .eq('status', 'borrowed');

      setActiveMember({ ...data, currentBorrows: count || 0 });
    } catch (err) {
      console.error(err);
      setActiveMember(null);
      setNotification(err.message || 'Gagal memuat data anggota. Pastikan Supabase terhubung.');
    } finally {
      setLoading(false);
    }
  };

  const handleScanBook = async () => {
    setLoading(true);
    setNotification('');
    try {
      const { data, error } = await supabase
        .from('books')
        .select('*')
        .eq('book_code', bookIdInput.toUpperCase())
        .single();
        
      if (error || !data) {
        throw new Error('Buku tidak ditemukan di database.');
      }
      
      if (data.available_stock > 0) {
        setActiveBook(data);
      } else {
        setActiveBook(null);
        setNotification('Stok buku sedang kosong (sedang dipinjam).');
      }
    } catch (err) {
      console.error(err);
      setActiveBook(null);
      setNotification(err.message || 'Gagal memuat data buku.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async () => {
    if (!activeMember || !activeBook) return;
    if (activeMember.currentBorrows >= activeMember.max_borrows) {
      setNotification(`Peminjaman ditolak: Batas maksimal peminjaman tercapai.`);
      return;
    }
    
    setLoading(true);
    try {
      // 1. Create borrow record (Due date +7 days)
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7);
      
      const { error: borrowError } = await supabase
        .from('borrows')
        .insert({
          member_id: activeMember.id,
          book_id: activeBook.id,
          due_date: dueDate.toISOString(),
          status: 'borrowed'
        });

      if (borrowError) throw borrowError;

      // 2. Decrease available stock
      const { error: updateError } = await supabase
        .from('books')
        .update({ available_stock: activeBook.available_stock - 1 })
        .eq('id', activeBook.id);

      if (updateError) throw updateError;

      setNotification(`Sukses: Buku "${activeBook.title}" berhasil dipinjamkan kepada ${activeMember.name}.`);
      setActiveMember(null);
      setActiveBook(null);
      setMemberIdInput('');
      setBookIdInput('');
    } catch (err) {
      console.error(err);
      setNotification('Terjadi kesalahan saat memproses peminjaman.');
    } finally {
      setLoading(false);
    }
  };

  // --- Handlers for Pengembalian ---
  const handleScanReturnBook = async () => {
    setLoading(true);
    setNotification('');
    try {
      // Find the book first
      const { data: book, error: bookError } = await supabase
        .from('books')
        .select('id, title, book_code, available_stock')
        .eq('book_code', returnBookIdInput.toUpperCase())
        .single();
        
      if (bookError || !book) throw new Error('Buku tidak ditemukan.');

      // Find active borrow for this book (pick the oldest one if multiple are borrowed)
      const { data: borrowData, error: borrowError } = await supabase
        .from('borrows')
        .select('*, members(name)')
        .eq('book_id', book.id)
        .eq('status', 'borrowed')
        .order('borrow_date', { ascending: true })
        .limit(1);

      const borrow = borrowData && borrowData.length > 0 ? borrowData[0] : null;

      if (borrowError || !borrow) {
        throw new Error('Buku ini tidak sedang dipinjam.');
      }

      // Calculate fines if late
      const dueDate = new Date(borrow.due_date);
      const today = new Date();
      let fine = 0;
      let isLate = false;
      
      if (today > dueDate) {
        isLate = true;
        const diffTime = Math.abs(today - dueDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        fine = diffDays * 2000; // Rp 2000 per day late
      }

      setReturnInfo({ 
        ...borrow, 
        bookId: book.id,
        bookCode: book.book_code,
        bookTitle: book.title, 
        memberName: borrow.members.name,
        available_stock: book.available_stock,
        isLate,
        fine
      });
    } catch (err) {
      console.error(err);
      setReturnInfo(null);
      setNotification(err.message || 'Gagal mengambil data peminjaman.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckin = async () => {
    if (!returnInfo) return;
    
    setLoading(true);
    try {
      // 1. Update borrow status
      const { error: borrowError } = await supabase
        .from('borrows')
        .update({ 
          status: 'returned', 
          return_date: new Date().toISOString(),
          fine_amount: returnInfo.fine 
        })
        .eq('id', returnInfo.id);

      if (borrowError) throw borrowError;

      // 2. Increase available stock
      const { error: updateError } = await supabase
        .from('books')
        .update({ available_stock: returnInfo.available_stock + 1 })
        .eq('id', returnInfo.bookId);

      if (updateError) throw updateError;

      const fineMsg = returnInfo.fine > 0 ? ` Denda Rp ${returnInfo.fine} telah tercatat.` : '';
      setNotification(`Sukses: Buku "${returnInfo.bookTitle}" telah dikembalikan.${fineMsg}`);
      setReturnInfo(null);
      setReturnBookIdInput('');
    } catch (err) {
      console.error(err);
      setNotification('Terjadi kesalahan saat memproses pengembalian.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container circulation-page animate-fade-in">
      <header className="circulation-header">
        <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
          <div>
            <h1>Sirkulasi Perpustakaan</h1>
            <p>Proses peminjaman dan pengembalian terintegrasi dengan Database (Supabase).</p>
          </div>
          <div className="database-badge">
            <Database size={16} /> Live Database Active
          </div>
        </div>
      </header>

      <div className="circulation-tabs glass">
        <button 
          className={`tab-btn ${activeTab === 'peminjaman' ? 'active' : ''}`}
          onClick={() => { setActiveTab('peminjaman'); setNotification(''); }}
        >
          Peminjaman Buku
        </button>
        <button 
          className={`tab-btn ${activeTab === 'pengembalian' ? 'active' : ''}`}
          onClick={() => { setActiveTab('pengembalian'); setNotification(''); }}
        >
          Pengembalian Buku
        </button>
      </div>

      {notification && (
        <div className={`notification-banner ${notification.startsWith('Sukses') ? 'success' : 'error'}`}>
          {notification.startsWith('Sukses') ? <Check size={20} /> : <X size={20} />}
          <span>{notification}</span>
        </div>
      )}

      {activeTab === 'peminjaman' && (
        <div className="circulation-content grid-2-col">
          {/* Panel Scanner */}
          <div className="card p-6 scanner-panel">
            <h2>Scan Barcode / Input Manual</h2>
            
            <div className="input-group">
              <label><User size={16}/> Kode Anggota (Contoh: M-001)</label>
              <div className="scan-input-wrapper">
                <input 
                  type="text" 
                  value={memberIdInput}
                  onChange={(e) => setMemberIdInput(e.target.value)}
                  placeholder="M-001"
                />
                <Button variant="secondary" onClick={handleScanMember} disabled={loading}>
                  {loading ? '...' : 'Cari'}
                </Button>
              </div>
            </div>

            <div className="input-group">
              <label><Book size={16}/> Kode Buku (Contoh: B-101)</label>
              <div className="scan-input-wrapper">
                <input 
                  type="text" 
                  value={bookIdInput}
                  onChange={(e) => setBookIdInput(e.target.value)}
                  placeholder="B-101"
                />
                <Button variant="secondary" onClick={handleScanBook} disabled={loading}>
                  {loading ? '...' : 'Cari'}
                </Button>
              </div>
            </div>
            
            <div className="mock-scanner">
              <QrCode size={48} className="scanner-icon animate-pulse" />
              <p>Menunggu pemindaian barcode...</p>
            </div>
          </div>

          {/* Panel Informasi & Checkout */}
          <div className="card p-6 info-panel">
            <h2>Konfirmasi Peminjaman</h2>
            
            <div className="info-box">
              <h3>Data Anggota</h3>
              {activeMember ? (
                <div className="info-details">
                  <p><strong>Nama:</strong> {activeMember.name}</p>
                  <p><strong>Status:</strong> {activeMember.status}</p>
                  <p><strong>Batas Pinjam:</strong> {activeMember.currentBorrows} / {activeMember.max_borrows}</p>
                </div>
              ) : (
                <p className="text-muted">Scan Kode Anggota terlebih dahulu.</p>
              )}
            </div>

            <div className="info-box">
              <h3>Data Buku</h3>
              {activeBook ? (
                <div className="info-details">
                  <p><strong>Judul:</strong> {activeBook.title}</p>
                  <p><strong>Kode Buku:</strong> {activeBook.book_code}</p>
                  <span className="status-badge success">Tersedia: {activeBook.available_stock}</span>
                </div>
              ) : (
                <p className="text-muted">Scan Kode Buku terlebih dahulu.</p>
              )}
            </div>

            <Button 
              variant="accent" 
              className="checkout-btn" 
              disabled={!activeMember || !activeBook || loading}
              onClick={handleCheckout}
            >
              {loading ? 'Memproses...' : 'Proses Peminjaman'}
            </Button>
          </div>
        </div>
      )}

      {activeTab === 'pengembalian' && (
        <div className="circulation-content grid-2-col">
          {/* Panel Scanner */}
          <div className="card p-6 scanner-panel">
            <h2>Scan Buku yang Dikembalikan</h2>
            
            <div className="input-group">
              <label><Book size={16}/> Kode Buku (Contoh: B-101)</label>
              <div className="scan-input-wrapper">
                <input 
                  type="text" 
                  value={returnBookIdInput}
                  onChange={(e) => setReturnBookIdInput(e.target.value)}
                  placeholder="B-101"
                />
                <Button variant="secondary" onClick={handleScanReturnBook} disabled={loading}>
                   {loading ? '...' : 'Cari'}
                </Button>
              </div>
            </div>
            
            <div className="mock-scanner">
              <QrCode size={48} className="scanner-icon animate-pulse" />
              <p>Scan barcode di buku...</p>
            </div>
          </div>

          {/* Panel Informasi & Checkin */}
          <div className="card p-6 info-panel">
            <h2>Data Pengembalian</h2>
            
            {returnInfo ? (
              <div className="info-details">
                <div className="info-box">
                  <p><strong>Buku:</strong> {returnInfo.bookTitle}</p>
                  <p><strong>Peminjam:</strong> {returnInfo.memberName}</p>
                  <p><strong>Tenggat Waktu:</strong> {new Date(returnInfo.due_date).toLocaleDateString()}</p>
                </div>
                
                {returnInfo.isLate && (
                  <div className="late-warning">
                    <h4>Terlambat Mengembalikan!</h4>
                    <p>Total Denda Keterlambatan: <strong>Rp {returnInfo.fine}</strong></p>
                  </div>
                )}
                
                <Button variant="primary" className="checkout-btn mt-4" onClick={handleCheckin} disabled={loading}>
                  {loading ? 'Memproses...' : 'Terima Buku & Proses Pengembalian'}
                </Button>
              </div>
            ) : (
              <p className="text-muted">Silakan scan Kode buku yang akan dikembalikan.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Circulation;
