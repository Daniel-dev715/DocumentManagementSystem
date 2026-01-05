/**
 * Main App Component
 * Routing and layout
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import DocumentsPage from './pages/DocumentsPage';
import EditorPage from './pages/EditorPage';
import './App.css';

/**
 * Protected Route Component
 */
function ProtectedRoute({ element }: { element: React.ReactNode }) {
  const { token } = useAuth();
  return token ? <>{element}</> : <Navigate to="/login" />;
}

/**
 * Main App Layout
 */
function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-layout">
      <nav className="navbar">
        <div className="nav-brand">
          <h2>DocMgmt</h2>
        </div>
        <div className="nav-center">
          <a href="/documents">Documents</a>
          <a href="/search">Search</a>
        </div>
        <div className="nav-right">
          {user && (
            <>
              <span className="user-name">{user.fullName}</span>
              <button onClick={logout} className="btn btn-secondary">
                Logout
              </button>
            </>
          )}
        </div>
      </nav>

      <main className="main-content">
        <Routes>
          <Route path="/documents" element={<ProtectedRoute element={<DocumentsPage />} />} />
          <Route path="/documents/:id" element={<ProtectedRoute element={<EditorPage />} />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/documents" />} />
        </Routes>
      </main>
    </div>
  );
}

/**
 * Root App Component
 */
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    </BrowserRouter>
  );
}
