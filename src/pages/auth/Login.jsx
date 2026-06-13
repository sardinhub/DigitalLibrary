import React, { useState, useEffect } from 'react';
import { BookOpen, User, KeyRound, AlertCircle, ArrowLeft } from 'lucide-react';
import Button from '../../components/ui/Button';
import { supabase } from '../../config/supabase';
import './Login.css';

const Login = ({ onLogin, initialTab = 'member', onBack }) => {
  const [activeTab, setActiveTab] = useState(initialTab); // 'member' or 'admin'
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Update tab if initialTab changes
  useEffect(() => {
    setActiveTab(initialTab);
    setError('');
    setInputValue('');
  }, [initialTab]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (activeTab === 'admin') {
        // Mock Admin Login
        if (inputValue.toLowerCase() === 'admin') {
          onLogin({ role: 'admin', name: 'Administrator', id: 'admin-01' });
        } else {
          throw new Error('ID Admin tidak valid. Gunakan "admin" untuk masuk.');
        }
      } else {
        // Member Login - Validate against Supabase
        const { data, error: dbError } = await supabase
          .from('members')
          .select('*')
          .eq('member_code', inputValue.toUpperCase())
          .single();

        if (dbError || !data) {
          throw new Error('Kode Anggota tidak ditemukan. Pastikan Anda sudah terdaftar.');
        }

        // Login success
        onLogin({ role: 'member', ...data });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container animate-fade-in">
      {onBack && (
        <button 
          onClick={onBack} 
          className="back-to-landing-btn"
          style={{ position: 'absolute', top: '2rem', left: '2rem', background: 'white', border: 'none', borderRadius: '50%', width: '48px', height: '48px', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', color: 'var(--text-dark)' }}
        >
          <ArrowLeft size={24} />
        </button>
      )}
      
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <BookOpen size={32} />
            <span>DigiLib</span>
          </div>
          <p>Sistem Informasi Perpustakaan Digital</p>
        </div>

        <div className="login-tabs">
          <button 
            className={`login-tab ${activeTab === 'member' ? 'active' : ''}`}
            onClick={() => { setActiveTab('member'); setError(''); setInputValue(''); }}
          >
            Masuk Anggota
          </button>
          <button 
            className={`login-tab ${activeTab === 'admin' ? 'active' : ''}`}
            onClick={() => { setActiveTab('admin'); setError(''); setInputValue(''); }}
          >
            Masuk Admin
          </button>
        </div>

        <div className="login-form-container">
          {error && (
            <div className="login-error animate-fade-in">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="loginId">
                {activeTab === 'member' ? 'Kode Anggota' : 'ID Admin'}
              </label>
              <div className="input-with-icon">
                <div className="input-icon">
                  {activeTab === 'member' ? <User size={18} /> : <KeyRound size={18} />}
                </div>
                <input 
                  type="text" 
                  id="loginId" 
                  placeholder={activeTab === 'member' ? 'Contoh: M-001' : 'Ketik "admin"'} 
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  required
                  autoFocus
                  autoComplete="off"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" style={{ width: '100%', padding: '0.85rem' }} disabled={loading}>
              {loading ? 'Memverifikasi...' : 'Masuk Sekarang'}
            </Button>
            
            {activeTab === 'member' && (
              <p style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Gunakan ID <strong>M-001</strong> untuk demo anggota.
              </p>
            )}
            {activeTab === 'admin' && (
              <p style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Gunakan kata <strong>admin</strong> untuk masuk sebagai admin.
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
