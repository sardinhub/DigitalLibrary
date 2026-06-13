import React, { useState, useEffect } from 'react';
import { Users, BookOpen, AlertTriangle, TrendingUp, Send } from 'lucide-react';
import { supabase } from '../../config/supabase';
import './Dashboard.css';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalBooks: 0,
    activeMembers: 0,
    currentMonthBorrows: 0,
    lateReturnsCount: 0
  });
  const [lateBorrows, setLateBorrows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        // 1. Total Books
        const { count: booksCount } = await supabase
          .from('books')
          .select('*', { count: 'exact', head: true });

        // 2. Active Members
        const { count: membersCount } = await supabase
          .from('members')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'Active');

        // 3. Borrows this month
        const today = new Date();
        const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString();
        const { count: borrowsCount } = await supabase
          .from('borrows')
          .select('*', { count: 'exact', head: true })
          .gte('borrow_date', firstDayOfMonth);

        // 4. Late returns (Due date passed and still borrowed)
        const todayISO = today.toISOString();
        const { data: lateData, error: lateError } = await supabase
          .from('borrows')
          .select(`
            id, due_date,
            members ( name, phone ),
            books ( title, type )
          `)
          .eq('status', 'borrowed')
          .lt('due_date', todayISO);

        if (lateError) throw lateError;

        setStats({
          totalBooks: booksCount || 0,
          activeMembers: membersCount || 0,
          currentMonthBorrows: borrowsCount || 0,
          lateReturnsCount: lateData ? lateData.length : 0
        });

        setLateBorrows(lateData || []);

      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const calculateFine = (dueDate) => {
    const due = new Date(dueDate);
    const today = new Date();
    const diffTime = today - due;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > 0) {
      return diffDays * 2000; // Denda Rp 2.000 per hari
    }
    return 0;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);
  };

  const getWhatsAppLink = (phone, memberName, bookTitle, dueDate, fine) => {
    if (!phone) return '#';
    // Format nomor hp agar selalu berawal dari 62 tanpa spasi atau +
    let cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) cleanPhone = '62' + cleanPhone.substring(1);
    
    const message = `Halo Sdr/i ${memberName},\n\nKami dari Perpustakaan Digital menginformasikan bahwa masa pinjam buku *${bookTitle}* telah melewati batas waktu pengembalian (${formatDate(dueDate)}).\n\nMohon segera melakukan pengembalian. Total denda keterlambatan Anda saat ini diperkirakan sebesar *${formatCurrency(fine)}*.\n\nTerima kasih.`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="container dashboard-page animate-fade-in">
      <header className="dashboard-header">
        <h1>Admin Dashboard</h1>
        <p>Ikhtisar sistem perpustakaan digital.</p>
      </header>

      <div className="admin-stats-grid">
        <div className="stat-card glass">
          <BookOpen size={32} className="stat-icon" />
          <div className="stat-info">
            <span className="stat-value">{loading ? '...' : stats.totalBooks}</span>
            <span className="stat-label">Total Buku</span>
          </div>
        </div>
        
        <div className="stat-card glass">
          <Users size={32} className="stat-icon" style={{ color: 'var(--secondary-color)' }} />
          <div className="stat-info">
            <span className="stat-value">{loading ? '...' : stats.activeMembers}</span>
            <span className="stat-label">Anggota Aktif</span>
          </div>
        </div>
        
        <div className="stat-card glass">
          <TrendingUp size={32} className="stat-icon success" />
          <div className="stat-info">
            <span className="stat-value">{loading ? '...' : stats.currentMonthBorrows}</span>
            <span className="stat-label">Peminjaman Bulan Ini</span>
          </div>
        </div>

        <div className="stat-card glass" style={{ borderLeft: '4px solid var(--danger-color)' }}>
          <AlertTriangle size={32} className="stat-icon" style={{ color: 'var(--danger-color)' }} />
          <div className="stat-info">
            <span className="stat-value">{loading ? '...' : stats.lateReturnsCount}</span>
            <span className="stat-label">Terlambat Dikembalikan</span>
          </div>
        </div>
      </div>

      <div className="dashboard-sections mt-8">
        <section className="card p-6">
          <div className="section-header">
            <h2>Peringatan Keterlambatan</h2>
          </div>
          <div className="late-returns-list">
             <table className="admin-table">
               <thead>
                 <tr>
                   <th>Anggota</th>
                   <th>Buku</th>
                   <th>Tenggat</th>
                   <th>Perkiraan Denda</th>
                   <th>Aksi</th>
                 </tr>
               </thead>
               <tbody>
                 {loading ? (
                   <tr><td colSpan="5" className="text-center text-muted">Memuat data...</td></tr>
                 ) : lateBorrows.length > 0 ? (
                   lateBorrows.map(borrow => {
                     const fine = calculateFine(borrow.due_date);
                     const phone = borrow.members?.phone;
                     
                     return (
                       <tr key={borrow.id}>
                         <td>
                            <strong>{borrow.members?.name}</strong>
                            {phone && <div className="text-small text-muted">+{phone}</div>}
                         </td>
                         <td>
                            {borrow.books?.title}
                            <div className="text-small text-muted">{borrow.books?.type === 'E-book' ? 'Digital' : 'Fisik'}</div>
                         </td>
                         <td><span className="text-danger">{formatDate(borrow.due_date)}</span></td>
                         <td className="text-danger">{borrow.books?.type === 'Physical' ? formatCurrency(fine) : '-'}</td>
                         <td>
                           {phone ? (
                             <a 
                               href={getWhatsAppLink(phone, borrow.members?.name, borrow.books?.title, borrow.due_date, borrow.books?.type === 'Physical' ? fine : 0)} 
                               target="_blank" 
                               rel="noopener noreferrer"
                               className="action-link"
                               style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                             >
                               <Send size={14} /> Kirim WA
                             </a>
                           ) : (
                             <span className="text-muted text-small">Tidak ada No. HP</span>
                           )}
                         </td>
                       </tr>
                     );
                   })
                 ) : (
                   <tr><td colSpan="5" className="text-center text-muted">Bagus! Tidak ada peminjaman yang terlambat saat ini.</td></tr>
                 )}
               </tbody>
             </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;
