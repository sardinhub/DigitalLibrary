import React, { useState, useEffect } from 'react';
import { Clock, BookMarked, CheckCircle2, User, BookOpen, AlertCircle, Calendar, ShieldAlert, Sparkles, Book } from 'lucide-react';
import Button from '../../components/ui/Button';
import { supabase } from '../../config/supabase';
import { Link } from 'react-router-dom';
import './Dashboard.css';

const MemberDashboard = ({ user }) => {
  const [activeBorrows, setActiveBorrows] = useState([]);
  const [borrowHistory, setBorrowHistory] = useState([]);
  const [availableBooks, setAvailableBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !user.id) return;
    
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        // 1. Fetch Borrows (Active & History)
        const { data: borrowsData, error: borrowsError } = await supabase
          .from('borrows')
          .select(`
            *,
            books (*)
          `)
          .eq('member_id', user.id)
          .order('borrow_date', { ascending: false });

        if (borrowsError) throw borrowsError;

        const active = [];
        const history = [];

        borrowsData.forEach(b => {
          if (b.status === 'borrowed') {
            active.push(b);
          } else if (b.status === 'returned') {
            history.push(b);
          }
        });

        setActiveBorrows(active);
        setBorrowHistory(history);

        // 2. Fetch Available Books (max 4 for recommendation)
        const { data: booksData, error: booksError } = await supabase
          .from('books')
          .select('*')
          .gt('available_stock', 0)
          .order('created_at', { ascending: false })
          .limit(4);

        if (booksError) throw booksError;
        setAvailableBooks(booksData);

      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const getDaysRemaining = (dueDate) => {
    const due = new Date(dueDate);
    const today = new Date();
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  if (!user) return <div className="container dashboard-page">Memuat profil...</div>;

  return (
    <div className="container dashboard-page animate-fade-in">
      <header className="dashboard-header">
        <h1>Dashboard Anggota</h1>
        <p>Selamat datang kembali, <strong>{user.name}</strong>!</p>
      </header>

      <div className="dashboard-grid">
        {/* Kolom Kiri: Profil & Aturan */}
        <div className="dashboard-sidebar">
          
          {/* Card Profil Anggota */}
          <section className="profile-card card p-5 mb-4">
            <div className="section-header" style={{ marginBottom: '1rem' }}>
              <h2><User size={20} className="icon-accent" /> Profil Aktif</h2>
            </div>
            <div className="profile-details">
              <div className="profile-item">
                <span className="profile-label">Nama Lengkap</span>
                <span className="profile-value">{user.name}</span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Kode Anggota</span>
                <span className="profile-value code-badge">{user.member_code}</span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Email</span>
                <span className="profile-value">{user.email || '-'}</span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Status Keanggotaan</span>
                <span className="profile-value">
                  <span className={`status-badge ${user.status === 'Active' ? 'success' : 'error'}`}>
                    {user.status === 'Active' ? 'Aktif' : 'Non-aktif'}
                  </span>
                </span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Batas Pinjaman</span>
                <span className="profile-value">{activeBorrows.length} / {user.max_borrows} Buku</span>
              </div>
            </div>
          </section>

          {/* Aturan Peminjaman */}
          <section className="rules-card card p-5">
            <div className="section-header" style={{ marginBottom: '1rem' }}>
              <h2><ShieldAlert size={20} className="icon-accent" style={{ color: 'var(--accent-color)' }} /> Aturan Peminjaman</h2>
            </div>
            <ul className="rules-list">
              <li>Maksimal meminjam <strong>{user.max_borrows} buku</strong> secara bersamaan.</li>
              <li>Durasi peminjaman standar adalah <strong>14 hari</strong>.</li>
              <li>Keterlambatan pengembalian akan dikenakan sanksi peringatan.</li>
              <li>Buku yang hilang atau rusak saat dipinjam menjadi tanggung jawab penuh peminjam.</li>
              <li>E-book tidak memiliki masa denda, namun akses akan otomatis tertutup setelah masa pinjam habis.</li>
            </ul>
          </section>

        </div>

        {/* Kolom Kanan: Peminjaman & Katalog */}
        <div className="dashboard-main">
          
          {/* Sedang Dipinjam */}
          <section className="active-borrows card p-5 mb-4">
            <div className="section-header">
              <h2><Clock size={24} className="icon-accent" /> Sedang Dipinjam</h2>
            </div>
            
            {loading ? (
              <p className="text-muted">Memuat data peminjaman...</p>
            ) : activeBorrows.length > 0 ? (
              <div className="borrow-list">
                {activeBorrows.map(borrow => {
                  const daysLeft = getDaysRemaining(borrow.due_date);
                  const isLate = daysLeft < 0;

                  return (
                    <div className="borrow-item" key={borrow.id}>
                      {borrow.books?.cover_url && (
                        <img src={borrow.books.cover_url} alt="Cover" className="borrow-cover" />
                      )}
                      <div className="borrow-item-info">
                        <h3>{borrow.books?.title || 'Buku Tidak Diketahui'}</h3>
                        <p className="text-muted text-small">
                          {borrow.books?.type === 'E-book' ? 'E-book' : 'Buku Fisik'} • Dipinjam: {formatDate(borrow.borrow_date)}
                        </p>
                        <p className="text-main" style={{ marginTop: '0.25rem' }}>
                          Tenggat: <strong>{formatDate(borrow.due_date)}</strong>
                        </p>
                        
                        {isLate ? (
                          <span className="warning-badge error" style={{marginTop: '0.5rem', display: 'inline-block'}}>
                            <AlertCircle size={14} style={{display:'inline', verticalAlign:'middle', marginRight:'4px'}}/> 
                            Terlambat {Math.abs(daysLeft)} hari
                          </span>
                        ) : daysLeft <= 3 ? (
                          <span className="warning-badge" style={{marginTop: '0.5rem', display: 'inline-block'}}>
                            <Clock size={14} style={{display:'inline', verticalAlign:'middle', marginRight:'4px'}}/> 
                            H-{daysLeft} Pengembalian
                          </span>
                        ) : null}
                      </div>
                      {borrow.books?.type === 'E-book' ? (
                        <Button variant="primary" style={{alignSelf: 'center'}}>Baca E-book</Button>
                      ) : (
                        <div className="status-badge physical" style={{alignSelf: 'center'}}>Belum Dikembalikan</div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">
                <BookOpen size={48} className="text-muted" style={{opacity: 0.3, marginBottom: '1rem'}} />
                <p>Anda belum memiliki pinjaman aktif.</p>
                <Link to="/">
                  <Button variant="outline" style={{marginTop: '1rem'}}>Mulai Jelajahi Katalog</Button>
                </Link>
              </div>
            )}
          </section>

          <div className="grid-2-col" style={{ gap: '1.5rem', marginBottom: '1.5rem' }}>
             {/* Riwayat Peminjaman */}
            <section className="history-card card p-5">
              <div className="section-header" style={{ marginBottom: '1rem' }}>
                <h2><Calendar size={20} className="icon-accent" style={{ color: 'var(--secondary-color)' }} /> Riwayat Peminjaman</h2>
              </div>
              
              {loading ? (
                <p className="text-muted">Memuat riwayat...</p>
              ) : borrowHistory.length > 0 ? (
                <ul className="history-list">
                  {borrowHistory.map(borrow => (
                    <li key={borrow.id} className="history-item">
                      <div className="history-title">{borrow.books?.title}</div>
                      <div className="history-date">Dikembalikan: {formatDate(borrow.return_date)}</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted text-small text-center mt-4">Belum ada riwayat membaca.</p>
              )}
            </section>

            {/* Rekomendasi Buku */}
            <section className="recommendation-card card p-5">
              <div className="section-header" style={{ marginBottom: '1rem' }}>
                <h2><Sparkles size={20} className="icon-accent" style={{ color: '#8B5CF6' }} /> Siap Dipinjam</h2>
              </div>
              
              {loading ? (
                <p className="text-muted">Memuat buku...</p>
              ) : availableBooks.length > 0 ? (
                <ul className="history-list">
                  {availableBooks.map(book => (
                    <li key={book.id} className="history-item" style={{display: 'flex', gap: '0.75rem', alignItems: 'center'}}>
                      {book.cover_url ? (
                        <img src={book.cover_url} alt="Cover" style={{width: '30px', height: '40px', objectFit: 'cover', borderRadius: '4px'}} />
                      ) : (
                        <div style={{width: '30px', height: '40px', backgroundColor: '#E2E8F0', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                          <Book size={16} color="#94A3B8" />
                        </div>
                      )}
                      <div>
                        <div className="history-title" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '180px' }}>{book.title}</div>
                        <div className="history-date">{book.author}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted text-small text-center mt-4">Koleksi buku sedang kosong.</p>
              )}
              
              <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                <Link to="/">
                  <Button variant="secondary" style={{width: '100%', fontSize: '0.9rem', padding: '0.5rem'}}>Lihat Semua Katalog</Button>
                </Link>
              </div>
            </section>
          </div>

        </div>
      </div>
    </div>
  );
};

export default MemberDashboard;
