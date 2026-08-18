import React, { useState } from 'react';
import { WalletCards, User, LogOut, LogIn, LayoutDashboard } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthModal from './AuthModal';

const Header = () => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [authTab, setAuthTab] = useState('login');

    const openAuth = (tab) => {
        setAuthTab(tab);
        setIsAuthModalOpen(true);
    };

    return (
        <>
            <header className="glass-panel sticky top-0 z-50 rounded-none border-t-0 border-l-0 border-r-0 border-b-slate-700/50 p-4">
                <div className="max-w-6xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <Link to="/dashboard" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                            <div className="bg-primary/20 p-2 rounded-lg">
                                <WalletCards className="text-primary w-6 h-6" />
                            </div>
                            <h1 className="text-xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                                LedgerSync
                            </h1>
                        </Link>

                        <Link
                            to="/dashboard"
                            className={`hidden sm:flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                                location.pathname === '/dashboard' || location.pathname === '/'
                                    ? 'bg-slate-800 text-primary border border-slate-700'
                                    : 'text-textMuted hover:text-white'
                            }`}
                        >
                            <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
                        </Link>
                    </div>

                    <div className="flex gap-3 items-center">
                        {user ? (
                            <div className="flex items-center gap-3 bg-slate-800/80 border border-slate-700/60 rounded-xl px-3 py-1.5">
                                <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">
                                    <User className="w-4 h-4" />
                                </div>
                                <span className="text-sm font-semibold text-white">{user.username}</span>
                                <button
                                    onClick={logout}
                                    title="Log Out"
                                    className="text-textMuted hover:text-danger transition-colors ml-1 p-1"
                                >
                                    <LogOut className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <div className="flex gap-2">
                                <button
                                    onClick={() => openAuth('login')}
                                    className="btn-secondary text-sm py-1.5 px-3 flex items-center gap-1.5"
                                >
                                    <LogIn className="w-4 h-4" /> Log In
                                </button>
                                <button
                                    onClick={() => openAuth('register')}
                                    className="btn-primary text-sm py-1.5 px-3"
                                >
                                    Register
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            <AuthModal
                isOpen={isAuthModalOpen}
                onClose={() => setIsAuthModalOpen(false)}
                defaultTab={authTab}
            />
        </>
    );
};

export default Header;
