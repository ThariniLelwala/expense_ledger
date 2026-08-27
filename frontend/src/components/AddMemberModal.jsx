import React, { useState, useEffect } from 'react';
import { X, Search, UserPlus, Loader2, Link2, Check } from 'lucide-react';
import { searchLedgerUsers, addLedgerMember } from '../services/api';

const AddMemberModal = ({ isOpen, ledgerId, existingMembers, onClose, onSuccess }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [addingUserId, setAddingUserId] = useState(null);
    const [guestName, setGuestName] = useState('');
    const [addingGuest, setAddingGuest] = useState(false);
    const [newlyCreatedGuest, setNewlyCreatedGuest] = useState(null);
    const [copiedInvite, setCopiedInvite] = useState(false);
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
            const res = await addLedgerMember(ledgerId, { name: guestName.trim() });
            setNewlyCreatedGuest(res.data);
            setGuestName('');
            onSuccess();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to add guest member');
        } finally {
            setAddingGuest(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-surface rounded-2xl shadow-2xl w-full max-w-md border border-border overflow-hidden flex flex-col max-h-[85vh]">
                {/* Modal Header */}
                <div className="flex justify-between items-center p-5 border-b border-border bg-secondary/40">
                    <h2 className="text-xl font-bold text-textMain flex items-center gap-2">
                        <UserPlus className="w-5 h-5 text-primary" /> Add Trip Member
                    </h2>
                    <button onClick={onClose} className="text-textMuted hover:text-textMain transition-colors p-1">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-border bg-secondary/20 px-5 pt-3 gap-4">
                    <button
                        onClick={() => setActiveTab('search')}
                        className={`pb-2.5 text-sm font-semibold border-b-2 transition-all ${
                            activeTab === 'search'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-textMuted hover:text-textMain'
                        }`}
                    >
                        Search Registered Users
                    </button>
                    <button
                        onClick={() => setActiveTab('guest')}
                        className={`pb-2.5 text-sm font-semibold border-b-2 transition-all ${
                            activeTab === 'guest'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-textMuted hover:text-textMain'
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
                                    className="input-field !pl-10 !pr-9 text-sm"
                                    placeholder="Search by display name or username..."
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
                                        Type a display name or username above to search registered accounts.
                                    </p>
                                ) : results.length === 0 && !loading ? (
                                    <p className="text-center py-6 text-xs text-textMuted">
                                        No available users found matching "{query}".
                                    </p>
                                ) : (
                                    results.map(user => {
                                        const displayName = user.display_name || user.username;
                                        return (
                                            <div
                                                key={user.id}
                                                className="flex items-center justify-between p-3 rounded-xl bg-secondary/30 border border-border hover:border-primary/50 transition-all"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs border border-primary/30 shrink-0">
                                                        {displayName.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="flex flex-col text-left">
                                                        <span className="font-semibold text-textMain text-sm leading-tight">{displayName}</span>
                                                        <span className="block text-[11px] text-textMuted leading-tight">@{user.username}</span>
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
                                        );
                                    })
                                )}
                            </div>
                        </>
                    ) : newlyCreatedGuest ? (
                        <div className="space-y-4 animate-in fade-in">
                            <div className="p-4 rounded-xl bg-success/10 border border-success/30 text-center space-y-2">
                                <div className="w-10 h-10 rounded-full bg-success/20 text-success flex items-center justify-center mx-auto">
                                    <Check className="w-5 h-5" />
                                </div>
                                <h4 className="text-sm font-bold text-textMain">{newlyCreatedGuest.name} Added as Guest!</h4>
                                <p className="text-xs text-textMuted">
                                    Share this secure tokenized invite link with them so they can view balances and record expenses without an account:
                                </p>
                                <div className="p-2.5 rounded-lg bg-background border border-border flex items-center justify-between gap-2 mt-2">
                                    <span className="text-xs text-textMuted truncate font-mono">
                                        {window.location.origin}/guest/{newlyCreatedGuest.invite_token}
                                    </span>
                                    <button
                                        onClick={() => {
                                            navigator.clipboard.writeText(`${window.location.origin}/guest/${newlyCreatedGuest.invite_token}`);
                                            setCopiedInvite(true);
                                            setTimeout(() => setCopiedInvite(false), 2000);
                                        }}
                                        className="btn-primary text-xs py-1.5 px-3 shrink-0 flex items-center gap-1 shadow-sm"
                                    >
                                        {copiedInvite ? <><Check className="w-3 h-3" /> Copied</> : <><Link2 className="w-3 h-3" /> Copy Link</>}
                                    </button>
                                </div>
                            </div>

                            <button
                                onClick={() => setNewlyCreatedGuest(null)}
                                className="btn-secondary w-full text-xs py-2 font-medium"
                            >
                                + Add Another Guest
                            </button>
                        </div>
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
