import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Catalog from './pages/member/Catalog';
import MemberDashboard from './pages/member/Dashboard';
import AdminDashboard from './pages/admin/Dashboard';
import Circulation from './pages/admin/Circulation';
import Inventory from './pages/admin/Inventory';
import Members from './pages/admin/Members';
import Login from './pages/auth/Login';
import Landing from './pages/Landing/Landing';

function App() {
  const [user, setUser] = useState(null);
  
  const [loginRole, setLoginRole] = useState(null);

  // Try to load session from local storage on mount
  useEffect(() => {
    const savedSession = localStorage.getItem('digilib_session');
    if (savedSession) {
      try {
        setUser(JSON.parse(savedSession));
      } catch (e) {
        console.error("Failed to parse session", e);
      }
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('digilib_session', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    setLoginRole(null);
    localStorage.removeItem('digilib_session');
  };

  // If not logged in, render either Landing Page or Login Page
  if (!user) {
    if (!loginRole) {
      return <Landing onSelectRole={(role) => setLoginRole(role)} />;
    }
    
    return <Login onLogin={handleLogin} initialTab={loginRole} onBack={() => setLoginRole(null)} />;
  }

  // Determine allowed routes based on role
  const isMember = user.role === 'member';
  const isAdmin = user.role === 'admin';

  return (
    <Router>
      <div className="app-container">
        <Navbar role={user.role} onLogout={handleLogout} userName={user.name} />
        
        <main>
          <Routes>
            {/* Conditional Routing Based on Role */}
            {isMember && (
              <>
                <Route path="/" element={<Catalog />} />
                <Route path="/dashboard" element={<MemberDashboard user={user} />} />
                {/* Redirect any admin URL to home for members */}
                <Route path="/admin/*" element={<Navigate to="/" replace />} />
              </>
            )}

            {isAdmin && (
              <>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/inventory" element={<Inventory />} />
                <Route path="/admin/members" element={<Members />} />
                <Route path="/admin/circulation" element={<Circulation />} />
                {/* Redirect any member URL to admin for admins */}
                <Route path="/" element={<Navigate to="/admin" replace />} />
                <Route path="/dashboard" element={<Navigate to="/admin" replace />} />
              </>
            )}
            
            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to={isAdmin ? "/admin" : "/"} replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
