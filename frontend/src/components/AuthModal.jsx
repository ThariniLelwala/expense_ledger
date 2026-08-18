import React, { useState } from 'react';
import { X, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AuthModal = ({ isOpen, onClose, defaultTab = 'login' }) => {
    const { login, register } = useAuth();
    const [isLogin, setIsLogin] = useState(defaultTab === 'login');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!username || !password) {
            setError('Please fill in all fields.');
            return;
        }

        setLoading(true);
        try {
            if (isLogin) {
                await login(username, password);
            } else {
                await register(username, password);
            }
            onClose();
        } catch (err) {
            setError(err.response?.data?.error || 'Authentication failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-surface rounded-2xl shadow-2xl w-full max-w-md border border-slate-700/80 overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex justify-between items-center p-5 border-b border-slate-700/50 bg-slate-800/40">
                    <div className="flex gap-2 p-1 bg-slate-900/80 rounded-xl border border-slate-700/60">
                        <button
                            onClick={() => { setIsLogin(true); setError(''); }}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${isLogin ? 'bg-primary text-white shadow-md' : 'text-textMuted hover:text-white'}`}
                        >
                            Log In
                        </button>
                        <button
                            onClick={() => { setIsLogin(false); setError(''); }}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${!isLogin ? 'bg-primary text-white shadow-md' : 'text-textMuted hover:text-white'}`}
                        >
                            Register
                        </button>
                    </div>
                    <button onClick={onClose} className="text-textMuted hover:text-white transition-colors p-1">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <h3 className="text-xl font-bold text-white">
                        {isLogin ? 'Welcome Back!' : 'Create Account'}
                    </h3>
                    <p className="text-sm text-textMuted mb-2">
                        {isLogin ? 'Sign in to access your ledgers and search friends.' : 'Create a global account to collaborate on trip ledgers.'}
                    </p>

                    {error && (
                        <div className="p-3 rounded-lg bg-danger/20 border border-danger/40 text-danger text-sm">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">Username</label>
                        <input
                            type="text"
                            className="input-field"
                            placeholder="Enter username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoFocus
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">Password</label>
                        <input
                            type="password"
                            className="input-field"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary w-full mt-4 h-11 flex items-center justify-center gap-2 text-base font-semibold"
                    >
                        {loading ? (
                            'Processing...'
                        ) : isLogin ? (
                            <><LogIn className="w-4 h-4" /> Log In</>
                        ) : (
                            <><UserPlus className="w-4 h-4" /> Register</>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AuthModal;
