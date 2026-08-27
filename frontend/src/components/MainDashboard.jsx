import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUserLedgers, createLedger } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Plus, Users, WalletCards, ArrowRight, Calendar, DollarSign, Sparkles, X } from 'lucide-react';
import AuthModal from './AuthModal';

const MainDashboard = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [ledgers, setLedgers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

    // Form state
    const [title, setTitle] = useState('');
    const [members, setMembers] = useState('');
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        if (user) {
            fetchUserLedgers();
        } else {
            setLedgers([]);
            setLoading(false);
        }
    }, [user]);

    const fetchUserLedgers = async () => {
        try {
            setLoading(true);
            const res = await getUserLedgers();
            setLedgers(res.data);
        } catch (err) {
            console.error('Error fetching ledgers:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateLedger = async (e) => {
        e.preventDefault();
        if (!title.trim()) {
            alert('Please provide a trip title.');
            return;
        }

        const membersList = members.split(',').map(m => m.trim()).filter(m => m);
        setCreating(true);
        try {
            const res = await createLedger({ title: title.trim(), days: 1, members: membersList });
            setIsCreateModalOpen(false);
            setTitle('');
            setMembers('');
            navigate(`/ledger/${res.data.id}`);
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to create ledger');
        } finally {
            setCreating(false);
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Top Welcome Banner */}
            <div className="glass-panel p-8 relative overflow-hidden bg-gradient-to-r from-background via-surface to-background border border-border">
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div>
                        <div className="flex items-center gap-2 text-primary font-semibold text-sm mb-2">
                            <Sparkles className="w-4 h-4" /> Trip Expense Workspace
                        </div>
                        <h2 className="text-3xl md:text-4xl font-extrabold text-textMain">
                            {user ? `Welcome back, ${user.display_name || user.username}!` : 'Event & Trip Expense Ledger'}
                        </h2>
                        <p className="text-textMuted mt-1 max-w-xl text-sm">
                            Manage multi-day trip ledgers, track custom cash payments, split itemized bills with selective sub-groups, and settle up effortlessly.
                        </p>
                    </div>

                    <button
                        onClick={() => {
                            if (!user) {
                                setIsAuthModalOpen(true);
                            } else {
                                setIsCreateModalOpen(true);
                            }
                        }}
                        className="btn-primary px-6 py-3 text-base flex items-center gap-2 shadow-xl shadow-primary/20 shrink-0 font-semibold"
                    >
                        <Plus className="w-5 h-5" /> Create New Trip
                    </button>
                </div>
            </div>

            {/* Dashboard Content */}
            {!user ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                    {/* Welcome Call to Action */}
                    <div className="flex flex-col justify-center space-y-6">
                        <h3 className="text-2xl md:text-3xl font-extrabold text-textMain leading-tight">
                            Split trip expenses and manage debts with ease
                        </h3>
                        <p className="text-textMuted text-sm leading-relaxed max-w-lg">
                            LedgerSync is a collaborative expense ledger designed specifically for events, vacations, and group activities. Log expenses, choose who is involved in each transaction, keep personal costs private, and see instantly who owes what.
                        </p>
                        <div className="flex flex-wrap gap-4 pt-2">
                            <button
                                onClick={() => {
                                    setIsAuthModalOpen(true);
                                }}
                                className="btn-primary px-6 py-3 font-semibold flex items-center gap-2 shadow-lg shadow-primary/20 text-sm animate-pulse"
                            >
                                Get Started Now <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                     {/* Features Card List */}
                    <div className="grid grid-cols-1 gap-4">
                        <div className="card hover:bg-secondary/40 transition-colors">
                            <h4 className="font-bold text-textMain mb-1 flex items-center gap-2.5 text-sm">
                                <span className="p-1.5 bg-primary/20 rounded-lg text-primary flex items-center justify-center"><Users className="w-4 h-4" /></span>
                                Private Collaborations
                            </h4>
                            <p className="text-xs text-textMuted leading-relaxed">
                                Ledger workspaces are strictly private. Only users added to the ledger can view or split expenses. No public access, no compromises.
                            </p>
                        </div>

                        <div className="card hover:bg-secondary/40 transition-colors">
                            <h4 className="font-bold text-textMain mb-1 flex items-center gap-2.5 text-sm">
                                <span className="p-1.5 bg-success/20 rounded-lg text-success flex items-center justify-center"><DollarSign className="w-4 h-4" /></span>
                                Selective Bill Splits
                            </h4>
                            <p className="text-xs text-textMuted leading-relaxed">
                                Not everyone splits everything. Select a customized sub-group for each bill or transaction so costs are divided accurately.
                            </p>
                        </div>

                        <div className="card hover:bg-secondary/40 transition-colors">
                            <h4 className="font-bold text-textMain mb-1 flex items-center gap-2.5 text-sm">
                                <span className="p-1.5 bg-purple-500/20 rounded-lg text-purple-400 flex items-center justify-center"><WalletCards className="w-4 h-4" /></span>
                                Smart Debt Simplification
                            </h4>
                            <p className="text-xs text-textMuted leading-relaxed">
                                LedgerSync automatically calculates settlements, simplifying complex back-and-forth debts into the minimum number of transfers.
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h3 className="text-xl font-bold text-textMain flex items-center gap-2">
                            <WalletCards className="w-5 h-5 text-primary" />
                            My Associated Trip Ledgers
                        </h3>
                        <span className="text-xs text-textMuted font-medium bg-secondary px-3 py-1 rounded-full border border-border">
                            {ledgers.length} {ledgers.length === 1 ? 'Trip' : 'Trips'} Total
                        </span>
                    </div>

                    {loading ? (
                        <div className="text-center py-20 text-textMuted animate-pulse">
                            Loading your trip ledgers...
                        </div>
                    ) : ledgers.length === 0 ? (
                        <div className="card text-center py-16 px-6 border-dashed border-border bg-secondary/10">
                            <WalletCards className="w-12 h-12 text-textMuted mx-auto mb-4" />
                            <h4 className="text-lg font-bold text-textMain mb-1">No Trip Ledgers Found</h4>
                            <p className="text-textMuted text-sm max-w-md mx-auto mb-6">
                                You haven't created or been added to any trip ledgers yet. Start by creating a new trip!
                            </p>
                            <button
                                onClick={() => setIsCreateModalOpen(true)}
                                className="btn-primary px-5 py-2.5 inline-flex items-center gap-2"
                            >
                                <Plus className="w-4 h-4" /> Create First Trip
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {ledgers.map(ledger => (
                                <div
                                    key={ledger.id}
                                    onClick={() => navigate(`/ledger/${ledger.id}`)}
                                    className="card bg-surface hover:bg-secondary/40 border border-border hover:border-primary/50 transition-all duration-200 cursor-pointer group flex flex-col justify-between"
                                >
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-start">
                                            <h4 className="font-bold text-lg text-textMain group-hover:text-primary transition-colors line-clamp-1">
                                                {ledger.title}
                                            </h4>
                                            <span className="text-xs text-textMuted flex items-center gap-1 bg-background px-2 py-1 rounded border border-border shrink-0">
                                                <Calendar className="w-3 h-3" />
                                                {new Date(ledger.created_at).toLocaleDateString()}
                                            </span>
                                        </div>

                                        <div className="flex gap-3 text-xs text-textMuted pt-1">
                                            <span className="flex items-center gap-1.5 bg-background px-2.5 py-1 rounded-md border border-border">
                                                <Users className="w-3.5 h-3.5 text-primary" />
                                                <strong className="text-textMain">{ledger.member_count}</strong> Members
                                            </span>
                                            <span className="flex items-center gap-1.5 bg-background px-2.5 py-1 rounded-md border border-border">
                                                <DollarSign className="w-3.5 h-3.5 text-success" />
                                                <strong className="text-textMain">${parseFloat(ledger.total_expenses || 0).toFixed(2)}</strong> Total
                                            </span>
                                        </div>
                                    </div>

                                    <div className="mt-6 pt-4 border-t border-border/40 flex justify-between items-center text-xs font-semibold text-primary group-hover:translate-x-1 transition-transform">
                                        <span>Open Workspace</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Create Trip Modal */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in">
                    <div className="bg-surface rounded-2xl shadow-2xl w-full max-w-md border border-border overflow-hidden flex flex-col">
                        <div className="flex justify-between items-center p-5 border-b border-border bg-secondary/40">
                            <h2 className="text-xl font-bold text-textMain flex items-center gap-2">
                                <Plus className="w-5 h-5 text-primary" /> Create New Trip Ledger
                            </h2>
                            <button onClick={() => setIsCreateModalOpen(false)} className="text-textMuted hover:text-textMain p-1">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateLedger} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">
                                    Event / Trip Title
                                </label>
                                <input
                                    type="text"
                                    className="input-field"
                                    placeholder="e.g. Weekend Tahoe Trip"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    autoFocus
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">
                                    Additional Guest Members (comma separated)
                                </label>
                                <input
                                    type="text"
                                    className="input-field"
                                    placeholder="Alice, Bob, Charlie"
                                    value={members}
                                    onChange={(e) => setMembers(e.target.value)}
                                />
                                {user && (
                                    <p className="text-xs text-primary mt-1">
                                        You ({user.display_name || user.username}) will automatically be linked as the primary participant.
                                    </p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={creating || !title.trim()}
                                className="btn-primary w-full h-11 flex items-center justify-center gap-2 mt-4 text-base font-semibold"
                            >
                                {creating ? 'Creating...' : <><Plus className="w-4 h-4" /> Create & Open Workspace</>}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <AuthModal
                isOpen={isAuthModalOpen}
                onClose={() => setIsAuthModalOpen(false)}
            />
        </div>
    );
};

export default MainDashboard;
