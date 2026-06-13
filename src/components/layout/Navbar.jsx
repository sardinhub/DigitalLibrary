import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, Search, User, LayoutDashboard, QrCode, Library, LogOut, Menu, X } from 'lucide-react';
import './Navbar.css';

const Navbar = ({ role = 'member', onLogout, userName }) => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const memberLinks = [
    { path: '/', label: 'Katalog', icon: Search },
    { path: '/dashboard', label: 'Rak Buku', icon: Library },
  ];

  const adminLinks = [
    { path: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/admin/members', label: 'Anggota', icon: User },
    { path: '/admin/inventory', label: 'Inventaris', icon: BookOpen },
    { path: '/admin/circulation', label: 'Sirkulasi', icon: QrCode },
  ];

  const links = role === 'admin' ? adminLinks : memberLinks;

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <nav className="navbar glass">
      <div className="container navbar-container">
        {/* Brand */}
        <Link to={role === 'admin' ? '/admin' : '/'} className="navbar-brand" onClick={handleNavClick}>
          <BookOpen className="brand-icon" />
          <span>DigiLib</span>
          {role === 'admin' && <span className="admin-badge">Admin</span>}
        </Link>

        {/* Mobile Menu Toggle Button */}
        <button className="mobile-menu-btn" onClick={toggleMobileMenu}>
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* Navigation Links */}
        <div className={`navbar-links ${mobileMenuOpen ? 'mobile-open' : ''}`}>
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path || (link.path !== '/' && link.path !== '/admin' && location.pathname.startsWith(link.path));
            return (
              <Link 
                key={link.path} 
                to={link.path} 
                className={`nav-link ${isActive ? 'active' : ''}`}
                onClick={handleNavClick}
              >
                <Icon size={18} />
                <span>{link.label}</span>
              </Link>
            );
          })}
          
          {/* Mobile Profile & Logout */}
          <div className="mobile-profile-section">
            <div className="profile-info">
              <User size={18} />
              <span>{userName || 'User'}</span>
            </div>
            <button className="logout-btn" onClick={onLogout}>
              <LogOut size={18} />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Desktop Profile & Logout */}
        <div className="navbar-user desktop-only">
          <div className="user-dropdown">
            <button className="user-btn">
              <User size={20} />
            </button>
            <div className="dropdown-menu">
              <div className="dropdown-header">
                <strong>{userName || 'User'}</strong>
                <small>{role === 'admin' ? 'Administrator' : 'Anggota'}</small>
              </div>
              <button className="dropdown-item text-danger" onClick={onLogout}>
                <LogOut size={16} /> Keluar
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Overlay for mobile menu */}
      {mobileMenuOpen && <div className="mobile-menu-overlay" onClick={() => setMobileMenuOpen(false)}></div>}
    </nav>
  );
};

export default Navbar;
