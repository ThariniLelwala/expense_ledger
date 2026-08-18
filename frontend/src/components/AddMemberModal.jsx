import React, { useState, useEffect } from 'react';
import { X, Search, UserPlus, Loader2, UserCheck, User } from 'lucide-react';
import { searchLedgerUsers, addLedgerMember } from '../services/api';

const AddMemberModal = ({ isOpen, ledgerId, existingMembers, onClose, onSuccess }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [addingUserId, setAddingUserId] = useState(null);
    const [guestName, setGuestName] = useState('');
    const [addingGuest, setAddingGuest] = useState(false);
    const [activeTab, setActiveTab] = useState('search'); // 'search' or 'guest'

    useEffect(() => {
        if (!query.trim()) {
            setResults([]);
            return;
        }

        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const res = await searchLedgerUsers(ledgerId, query.trim());
                setResults(res.data);
            } catch (err) {
                console.error('Error searching ledger users:', err);
            } finally {
                setLoading(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [query, ledgerId]);

    if (!isOpen) return null;

    const handleAddUser = async (user) => {
        setAddingUserId(user.id);
        try {
            await addLedgerMember(ledgerId, { user_id: user.id });
            setResults(prev => prev.filter(u => u.id !== user.id));
            onSuccess();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to add member');
        } finally {
            setAddingUserId(null);
        }
    };

    const handleAddGuest = async (e) => {
        e.preventDefault();
        if (!guestName.trim()) return;

        setAddingGuest(true);
        try {
            await addLedgerMember(ledgerId, { name: guestName.trim() });
            setGuestName('');
            onSuccess();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to add guest member');
        } finally {
            setAddingGuest(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-surface rounded-2xl shadow-2xl w-full max-w-md border border-slate-700/80 overflow-hidden flex flex-col max-h-[85vh]">
                {/* Modal Header */}
                <div className="flex justify-between items-center p-5 border-b border-slate-700/50 bg-slate-800/40">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <UserPlus className="w-5 h-5 text-primary" /> Add Trip Member
                    </h2>
                    <button onClick={onClose} className="text-textMuted hover:text-white transition-colors p-1">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-700/60 bg-slate-900/50 px-5 pt-3 gap-4">
                    <button
                        onClick={() => setActiveTab('search')}
                        className={`pb-2.5 text-sm font-semibold border-b-2 transition-all ${
                            activeTab === 'search'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-textMuted hover:text-white'
                        }`}
                    >
                        Search Registered Users
                    </button>
                    <button
                        onClick={() => setActiveTab('guest')}
                        className={`pb-2.5 text-sm font-semibold border-b-2 transition-all ${
                            activeTab === 'guest'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-textMuted hover:text-white'
                        }`}
                    >
                        Add Guest / Non-Registered
                    </button>
                </div>

                {/* Modal Content */}
                <div className="p-6 overflow-y-auto flex-1 space-y-4">
                    {activeTab === 'search' ? (
                        <>
                            <div className="relative">
                                <Search className="w-4 h-4 text-textMuted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    className="input-field pl-10 pr-9 text-sm"
                                    placeholder="Search by username..."
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    autoFocus
                                />
                                {loading && (
                                    <Loader2 className="w-4 h-4 text-primary animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                                )}
                            </div>

                            {/* Search Results */}
                            <div className="space-y-2 mt-4">
                                {!query.trim() ? (
                                    <p className="text-center py-6 text-xs text-textMuted">
                                        Type a username above to search registered accounts.
                                    </p>
                                ) : results.length === 0 && !loading ? (
                                    <p className="text-center py-6 text-xs text-textMuted">
                                        No available users found matching "{query}".
                                    </p>
                                ) : (
                                    results.map(user => (
                                        <div
                                            key={user.id}
                                            className="flex items-center justify-between p-3 rounded-xl bg-background/60 border border-slate-700/50 hover:border-slate-600 transition-all"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs border border-primary/30">
                                                    {user.username.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-white text-sm">{user.username}</span>
                                                    <span className="block text-[10px] text-textMuted">Registered User</span>
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => handleAddUser(user)}
                                                disabled={addingUserId === user.id}
                                                className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
                                            >
                                                {addingUserId === user.id ? (
                                                    'Adding...'
                                                ) : (
                                                    <><UserPlus className="w-3.5 h-3.5" /> + Add</>
                                                )}
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </>
                    ) : (
                        <form onSubmit={handleAddGuest} className="space-y-4">
                            <p className="text-xs text-textMuted">
                                Add a participant who doesn't have a registered account (e.g. "Cousin Mark").
                            </p>
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">
                                    Guest Name
                                </label>
                                <input
                                    type="text"
                                    className="input-field"
                                    placeholder="e.g. Mark Johnson"
                                    value={guestName}
                                    onChange={(e) => setGuestName(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={addingGuest || !guestName.trim()}
                                className="btn-primary w-full h-11 flex items-center justify-center gap-2 text-sm font-semibold"
                            >
                                {addingGuest ? 'Adding...' : <><UserPlus className="w-4 h-4" /> Add Guest Member</>}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AddMemberModal;
