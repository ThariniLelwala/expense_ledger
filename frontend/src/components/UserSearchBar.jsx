import React, { useState, useEffect, useRef } from 'react';
import { Search, UserPlus, Check, Loader2 } from 'lucide-react';
import { searchUsers, addLedgerMember } from '../services/api';

const UserSearchBar = ({ ledgerId, existingMembers, onMemberAdded }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [addingId, setAddingId] = useState(null);
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (!query.trim()) {
            setResults([]);
            setIsOpen(false);
            return;
        }

        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const res = await searchUsers(query.trim());
                setResults(res.data);
                setIsOpen(true);
            } catch (err) {
                console.error('Error searching users:', err);
            } finally {
                setLoading(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [query]);

    const handleAddUser = async (user) => {
        setAddingId(user.id);
        try {
            await addLedgerMember(ledgerId, { user_id: user.id });
            onMemberAdded();
            setQuery('');
            setIsOpen(false);
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to add member to ledger');
        } finally {
            setAddingId(null);
        }
    };

    const isMember = (userId) => {
        return existingMembers.some(m => m.user_id === userId);
    };

    return (
        <div ref={containerRef} className="relative w-full">
            <div className="relative">
                <Search className="w-4 h-4 text-textMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                    type="text"
                    className="input-field !pl-9 !pr-8 text-sm placeholder:text-textMuted/70"
                    placeholder="Search user by display name or username..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => query.trim() && setIsOpen(true)}
                />
                {loading && (
                    <Loader2 className="w-4 h-4 text-primary animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                )}
            </div>

            {isOpen && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-surface border border-border rounded-xl shadow-2xl z-50 max-h-60 overflow-y-auto divide-y divide-border">
                    {results.length === 0 ? (
                        <div className="p-3 text-center text-sm text-textMuted">
                            No users found matching "{query}"
                        </div>
                    ) : (
                        results.map(user => {
                            const alreadyAdded = isMember(user.id);
                            const displayName = user.display_name || user.username;
                            return (
                                <div
                                    key={user.id}
                                    className="p-3 flex items-center justify-between hover:bg-secondary/40 transition-colors text-sm"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs shrink-0 border border-primary/30">
                                            {displayName.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="flex flex-col text-left">
                                            <span className="font-medium text-textMain text-sm leading-tight">{displayName}</span>
                                            <span className="text-[11px] text-textMuted leading-tight">@{user.username}</span>
                                        </div>
                                    </div>

                                    {alreadyAdded ? (
                                        <span className="text-xs text-success flex items-center gap-1 font-medium bg-success/10 px-2 py-1 rounded-md border border-success/20">
                                            <Check className="w-3 h-3" /> Member
                                        </span>
                                    ) : (
                                        <button
                                            onClick={() => handleAddUser(user)}
                                            disabled={addingId === user.id}
                                            className="btn-primary text-xs py-1 px-3 flex items-center gap-1"
                                        >
                                            {addingId === user.id ? 'Adding...' : <><UserPlus className="w-3 h-3" /> Add</>}
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
};

export default UserSearchBar;
