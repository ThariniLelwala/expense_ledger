import React, { useState } from 'react';
import { WalletCards, LogOut, LogIn, LayoutDashboard, Sun, Moon } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import AuthModal from './AuthModal';

const Header = () => {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const location = useLocation();
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [authTab, setAuthTab] = useState('login');

    const openAuth = (tab) => {
        setAuthTab(tab);
        setIsAuthModalOpen(true);
    };

    return (
        <>
            <header className="glass-panel sticky top-0 z-50 rounded-none border-t-0 border-l-0 border-r-0 border-b-border p-4">
                <div className="max-w-6xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <Link to="/dashboard" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                            <div className="bg-primary/20 p-2 rounded-lg">
                                <WalletCards className="text-primary w-6 h-6" />
                            </div>
                            <h1 className="text-xl font-bold text-textMain">
                                LedgerSync
                            </h1>
                        </Link>

                        <Link
                            to="/dashboard"
                            className={`hidden sm:flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                                location.pathname === '/dashboard' || location.pathname === '/'
                                    ? 'bg-secondary text-primary border border-border'
                                    : 'text-textMuted hover:text-textMain'
                            }`}
                        >
                            <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
                        </Link>
                    </div>

                    <div className="flex gap-3 items-center">
                        {/* Theme Switcher Toggle Slider */}
                        <div 
                            onClick={toggleTheme}
                            className="relative w-14 h-7 rounded-full bg-secondary border border-border cursor-pointer p-0.5 transition-colors duration-300 flex items-center justify-between select-none shrink-0"
                            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                        >
                            <span className="pl-1 flex items-center justify-center">
                                <Sun className="w-3 h-3 text-amber-500" />
                            </span>
                            <span className="pr-1 flex items-center justify-center">
                                <Moon className="w-3 h-3 text-indigo-400" />
                            </span>
                            <div 
                                className={`absolute top-0.5 bottom-0.5 w-6 h-5.5 rounded-full bg-surface shadow-sm transform transition-transform duration-300 flex items-center justify-center border border-border ${
                                    theme === 'dark' ? 'translate-x-7' : 'translate-x-0.5'
                                }`}
                            >
                                {theme === 'dark' ? (
                                    <Moon className="w-2.5 h-2.5 text-indigo-400" />
                                ) : (
                                    <Sun className="w-2.5 h-2.5 text-amber-500" />
                                )}
                            </div>
                        </div>

                        {user ? (
                            <div className="flex items-center gap-2.5 bg-surface border border-border rounded-xl px-3 py-1.5">
                                <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                                    {(user.display_name || user.username).charAt(0).toUpperCase()}
                                </div>
                                <div className="flex flex-col text-left">
                                    <span className="text-xs font-semibold text-textMain leading-tight">{user.display_name || user.username}</span>
                                    {user.display_name && user.display_name !== user.username && (
                                        <span className="text-[10px] text-textMuted leading-tight">@{user.username}</span>
                                    )}
                                </div>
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
