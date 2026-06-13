import React from 'react';
import { BookOpen, UserCircle, Settings } from 'lucide-react';
import Button from '../../components/ui/Button';
import './Landing.css';

const Landing = ({ onSelectRole }) => {
  return (
    <div className="landing-container animate-fade-in">
      <div className="landing-overlay"></div>
      
      <div className="landing-content">
        <div className="landing-logo">
          <BookOpen size={64} color="white" />
        </div>
        
        <h1 className="landing-title">Digital Library</h1>
        <p className="landing-version">Versi 1.0</p>
        
        <div className="landing-divider"></div>
        
        <p className="landing-subtitle">Pilih portal akses Anda untuk masuk ke sistem.</p>
        
        <div className="landing-actions">
          <Button 
            variant="primary" 
            className="landing-btn"
            onClick={() => onSelectRole('admin')}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1.5rem', gap: '0.75rem', width: '200px', backgroundColor: 'var(--primary-color)' }}
          >
            <Settings size={32} />
            <span style={{ fontSize: '1.1rem', fontWeight: '600' }}>Akses Admin</span>
          </Button>

          <Button 
            variant="secondary" 
            className="landing-btn"
            onClick={() => onSelectRole('member')}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1.5rem', gap: '0.75rem', width: '200px', backgroundColor: 'var(--secondary-color)', color: 'white', border: 'none' }}
          >
            <UserCircle size={32} />
            <span style={{ fontSize: '1.1rem', fontWeight: '600' }}>Akses Anggota</span>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Landing;
