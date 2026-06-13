import React, { useState, useEffect } from 'react';
import { UserPlus, Users, Check, X, Database, Edit2, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import { supabase } from '../../config/supabase';
import './AdminForms.css'; // Shared CSS for admin forms

const Members = () => {
  const initialForm = {
    member_code: '',
    name: '',
    email: '',
    phone: '',
    max_borrows: 3
  };

  const [formData, setFormData] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState('');
  
  // Data State
  const [members, setMembers] = useState([]);
  const [fetching, setFetching] = useState(true);

  // Edit State
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);

  const fetchMembers = async () => {
    setFetching(true);
    try {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMembers(data || []);
    } catch (err) {
      console.error('Error fetching members:', err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditClick = (member) => {
    setEditMode(true);
    setEditId(member.id);
    setFormData({
      member_code: member.member_code,
      name: member.name,
      email: member.email || '',
      phone: member.phone || '',
      max_borrows: member.max_borrows
    });
    setNotification('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditMode(false);
    setEditId(null);
    setFormData(initialForm);
    setNotification('');
  };

  const handleDelete = async (id, memberName) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus anggota "${memberName}"?\nPerhatian: Jika anggota ini masih memiliki riwayat peminjaman, proses hapus mungkin akan gagal.`)) {
      return;
    }

    setNotification('');
    try {
      const { error } = await supabase
        .from('members')
        .delete()
        .eq('id', id);

      if (error) {
        if (error.code === '23503') {
           throw new Error('Tidak dapat menghapus anggota karena masih memiliki data peminjaman yang terikat.');
        }
        throw error;
      }
      
      setNotification('Sukses: Anggota berhasil dihapus.');
      fetchMembers();
      
      if (editId === id) {
        cancelEdit();
      }
    } catch (err) {
      console.error(err);
      setNotification(err.message || 'Gagal menghapus anggota.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setNotification('');

    try {
      const payload = {
        member_code: formData.member_code.toUpperCase(),
        name: formData.name,
        email: formData.email.trim() === '' ? null : formData.email.trim(),
        phone: formData.phone.trim() === '' ? null : formData.phone.trim(),
        max_borrows: parseInt(formData.max_borrows, 10)
      };

      if (editMode) {
        const { error } = await supabase
          .from('members')
          .update(payload)
          .eq('id', editId);

        if (error) {
          if (error.code === '23505' && error.message.includes('members_email_key')) {
            throw new Error('Alamat email tersebut sudah digunakan oleh anggota lain.');
          } else if (error.code === '23505' && error.message.includes('members_member_code_key')) {
            throw new Error('Kode Anggota tersebut sudah terdaftar.');
          }
          throw error;
        }

        setNotification('Sukses: Data anggota berhasil diperbarui.');
        cancelEdit();
      } else {
        const { error } = await supabase
          .from('members')
          .insert([payload]);

        if (error) {
          if (error.code === '23505' && error.message.includes('members_email_key')) {
            throw new Error('Alamat email tersebut sudah digunakan oleh anggota lain.');
          } else if (error.code === '23505' && error.message.includes('members_member_code_key')) {
            throw new Error('Kode Anggota tersebut sudah terdaftar.');
          }
          throw error;
        }

        setNotification('Sukses: Anggota baru berhasil didaftarkan.');
        setFormData(initialForm);
      }

      fetchMembers(); // Refresh the list
    } catch (err) {
      console.error(err);
      setNotification(err.message || (editMode ? 'Gagal memperbarui data anggota.' : 'Gagal mendaftarkan anggota.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container admin-page animate-fade-in">
      <header className="admin-header" style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
        <div>
          <h1>Manajemen Anggota</h1>
          <p>Kelola data dan daftarkan anggota perpustakaan digital.</p>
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
            {editMode ? <Edit2 size={24} className="icon-accent" /> : <UserPlus size={24} className="icon-accent" />}
            <h2>{editMode ? 'Edit Data Anggota' : 'Pendaftaran Anggota'}</h2>
          </div>

          <form onSubmit={handleSubmit} className="admin-form">
            <div className="form-group">
              <label htmlFor="member_code">Kode Anggota *</label>
              <input type="text" id="member_code" name="member_code" value={formData.member_code} onChange={handleChange} placeholder="Contoh: M-003" required />
            </div>

            <div className="form-group">
              <label htmlFor="name">Nama Lengkap *</label>
              <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} placeholder="Masukkan nama lengkap" required />
            </div>

            <div className="form-group">
              <label htmlFor="email">Alamat Email</label>
              <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} placeholder="email@example.com" />
            </div>

            <div className="form-group">
              <label htmlFor="phone">Nomor HP / WhatsApp</label>
              <input type="tel" id="phone" name="phone" value={formData.phone} onChange={handleChange} placeholder="Contoh: 628123456789" />
              <small className="text-muted" style={{fontSize: '0.8rem', marginTop: '0.25rem', display: 'block'}}>Awali dengan kode negara, contoh 62 untuk Indonesia tanpa tanda +</small>
            </div>

            <div className="form-group">
              <label htmlFor="max_borrows">Batas Maksimal Pinjam *</label>
              <input type="number" id="max_borrows" name="max_borrows" value={formData.max_borrows} onChange={handleChange} min="1" max="10" required />
            </div>

            <div className="form-actions" style={{ gap: '1rem' }}>
              {editMode && (
                <Button type="button" variant="secondary" onClick={cancelEdit} disabled={loading}>
                  Batal
                </Button>
              )}
              <Button type="submit" variant="primary" disabled={loading}>
                {loading ? 'Menyimpan...' : (editMode ? 'Update Data Anggota' : 'Daftarkan Anggota')}
              </Button>
            </div>
          </form>
        </div>

        {/* Tabel Data */}
        <div className="card p-6 data-card">
          <div className="form-header">
            <Users size={24} className="icon-accent" style={{color: 'var(--secondary-color)'}} />
            <h2>Daftar Anggota Terdaftar</h2>
          </div>
          
          <div className="table-responsive">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama & Kontak</th>
                  <th>Status</th>
                  <th>Limit</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {fetching ? (
                  <tr><td colSpan="5" className="text-center text-muted">Memuat data...</td></tr>
                ) : members.length > 0 ? (
                  members.map(m => (
                    <tr key={m.id}>
                      <td><span className="code-badge">{m.member_code}</span></td>
                      <td>
                        <strong 
                          className="clickable-title" 
                          onClick={() => handleEditClick(m)}
                          title="Klik untuk mengedit"
                        >
                          {m.name}
                        </strong>
                        {m.email && <div className="text-small text-muted">{m.email}</div>}
                        {m.phone && <div className="text-small text-muted">WA: +{m.phone}</div>}
                      </td>
                      <td>
                        <span className={`status-badge ${m.status === 'Active' ? 'success' : 'error'}`}>{m.status}</span>
                      </td>
                      <td>{m.max_borrows} Buku</td>
                      <td>
                        <button 
                          onClick={() => handleDelete(m.id, m.name)}
                          className="delete-btn"
                          title="Hapus Anggota"
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer', 
                            color: 'var(--danger-color)', padding: '0.25rem',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                          }}
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="5" className="text-center text-muted">Belum ada anggota yang terdaftar.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Members;
