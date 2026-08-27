import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Header from './components/Header';
import MainDashboard from './components/MainDashboard';
import LedgerDashboard from './components/LedgerDashboard';
import GuestLedgerView from './components/GuestLedgerView';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col bg-background text-textMain">
            <Header />
            <main className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full">
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<MainDashboard />} />
                <Route path="/ledger/:id" element={<LedgerDashboard />} />
                <Route path="/ledgers/:id" element={<LedgerDashboard />} />
                <Route path="/guest/:token" element={<GuestLedgerView />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
