import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getLedger, getExpenses, getSettlements, createLedger } from '../services/api';
import { Users, Receipt, ArrowRightLeft, Plus, UserPlus, UserCheck } from 'lucide-react';
import ExpenseModal from './ExpenseModal';
import MemberDetail from './MemberDetail';
import AddMemberModal from './AddMemberModal';
import { useAuth } from '../context/AuthContext';

const LedgerDashboard = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [ledger, setLedger] = useState(null);
    const [expenses, setExpenses] = useState([]);
    const [settlements, setSettlements] = useState({ balances: [], settlements: [] });
    const [loading, setLoading] = useState(true);

    const [isExpenseModalOpen, setExpenseModalOpen] = useState(false);
    const [isAddMemberModalOpen, setAddMemberModalOpen] = useState(false);
    const [selectedMemberId, setSelectedMemberId] = useState(null);

    // Temp state for creating a new ledger
    const [newLedgerTitle, setNewLedgerTitle] = useState('');
    const [newLedgerMembers, setNewLedgerMembers] = useState('');

    useEffect(() => {
        if (id) {
            fetchLedgerData();
        } else {
            setLoading(false);
        }
    }, [id]);

    const fetchLedgerData = async () => {
        try {
            setLoading(true);
            const ledgerRes = await getLedger(id);
            setLedger(ledgerRes.data);
            
            const expRes = await getExpenses(id);
            setExpenses(expRes.data);

            const stlRes = await getSettlements(id);
            setSettlements(stlRes.data);
        } catch (err) {
            console.error('Error fetching ledger data:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateLedger = async (e) => {
        e.preventDefault();
        const membersList = newLedgerMembers.split(',').map(m => m.trim()).filter(m => m);
        if (!newLedgerTitle) {
            alert('Please provide a ledger title.');
            return;
        }
        try {
            const res = await createLedger({ title: newLedgerTitle, days: 1, members: membersList });
            navigate(`/ledger/${res.data.id}`);
        } catch (err) {
            console.error(err);
            alert('Failed to create ledger');
        }
    };

    if (loading) return <div className="text-center py-20 text-textMuted animate-pulse">Loading ledger...</div>;

    if (!id || !ledger) {
        return (
            <div className="max-w-md mx-auto mt-16 card">
                <h2 className="text-2xl font-bold mb-2 text-center">Create New Ledger</h2>
                <p className="text-sm text-textMuted text-center mb-6">Set up a new trip ledger to split bills automatically.</p>

                <form onSubmit={handleCreateLedger} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">Event / Trip Title</label>
                        <input 
                            type="text" 
                            className="input-field" 
                            placeholder="e.g. Weekend Tahoe Trip"
                            value={newLedgerTitle}
                            onChange={(e) => setNewLedgerTitle(e.target.value)}
                            autoFocus
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">
                            Additional Members (comma separated)
                        </label>
                        <input 
                            type="text" 
                            className="input-field" 
                            placeholder="Alice, Bob, Charlie"
                            value={newLedgerMembers}
                            onChange={(e) => setNewLedgerMembers(e.target.value)}
                        />
                        {user && (
                            <p className="text-xs text-primary mt-1">
                                Note: You ({user.username}) will automatically be added as the primary member.
                            </p>
                        )}
                    </div>

                    <button type="submit" className="btn-primary w-full flex justify-center items-center gap-2 mt-4 h-11">
                        <Plus className="w-5 h-5" /> Create Ledger
                    </button>
                </form>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-700/60 pb-6">
                <div>
                    <h2 className="text-3xl font-bold text-white">{ledger.title}</h2>
                    <p className="text-textMuted flex items-center gap-2 mt-1 text-sm">
                        <Users className="w-4 h-4 text-primary" /> {ledger.members.length} Members in this trip
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => setAddMemberModalOpen(true)} 
                        className="btn-secondary flex items-center gap-2 px-4 py-2.5"
                    >
                        <UserPlus className="w-4 h-4 text-primary" /> Add Member
                    </button>
                    <button 
                        onClick={() => setExpenseModalOpen(true)} 
                        className="btn-primary flex items-center gap-2 px-5 py-2.5"
                    >
                        <Plus className="w-5 h-5" /> Add Expense
                    </button>
                </div>
            </div>

            {/* Trip Participants Pills Bar */}
            <div className="card bg-slate-800/40 p-5 space-y-3">
                <div className="flex justify-between items-center">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-textMuted flex items-center gap-2">
                        <Users className="w-4 h-4 text-primary" /> Active Trip Participants
                    </h3>
                    <button
                        onClick={() => setAddMemberModalOpen(true)}
                        className="text-xs text-primary hover:text-primaryHover font-medium flex items-center gap-1 transition-colors"
                    >
                        <Plus className="w-3.5 h-3.5" /> Invite / Add Member
                    </button>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                    {ledger.members.map(m => (
                        <div
                            key={m.id}
                            onClick={() => setSelectedMemberId(m.id)}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm cursor-pointer transition-all ${
                                selectedMemberId === m.id
                                    ? 'bg-primary/20 border-primary text-white font-semibold shadow-md shadow-primary/10'
                                    : 'bg-background/80 border-slate-700/80 text-slate-200 hover:border-slate-500'
                            }`}
                        >
                            <div className="w-6 h-6 rounded-full bg-primary/30 text-primary flex items-center justify-center text-xs font-bold border border-primary/40">
                                {m.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-medium">{m.name}</span>
                            {m.user_id ? (
                                <span title="Registered Account" className="text-primary"><UserCheck className="w-3.5 h-3.5" /></span>
                            ) : (
                                <span className="text-[10px] text-textMuted bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">Guest</span>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Balances and Settlements */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="card bg-gradient-to-br from-surface to-slate-800/80">
                        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2 text-white">
                            <ArrowRightLeft className="w-5 h-5 text-primary" /> Net Balances
                        </h3>
                        <div className="space-y-2.5">
                            {settlements.balances.map(b => (
                                <div 
                                    key={b.member_id} 
                                    className="flex justify-between items-center p-3 rounded-lg bg-background/50 hover:bg-background transition-colors cursor-pointer border border-slate-700/30"
                                    onClick={() => setSelectedMemberId(b.member_id)}
                                >
                                    <span className="font-medium text-slate-200">{b.name}</span>
                                    <span className={`font-bold text-base ${b.net_balance > 0 ? 'text-success' : b.net_balance < 0 ? 'text-danger' : 'text-textMuted'}`}>
                                        {b.net_balance > 0 ? '+' : ''}{b.net_balance.toFixed(2)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="card">
                        <h3 className="text-xl font-semibold mb-4 text-white">Smart Settlement Cards</h3>
                        {settlements.settlements.length === 0 ? (
                            <p className="text-textMuted italic text-sm">Everyone is settled up! 🎉</p>
                        ) : (
                            <div className="space-y-3">
                                {settlements.settlements.map((s, idx) => (
                                    <div key={idx} className="flex flex-col gap-1 p-3.5 rounded-xl bg-background/50 border border-slate-700/60">
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="font-semibold text-danger">{s.from}</span>
                                            <ArrowRightLeft className="w-4 h-4 text-textMuted" />
                                            <span className="font-semibold text-success">{s.to}</span>
                                        </div>
                                        <div className="text-center font-extrabold text-xl mt-1 text-white">${s.amount}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column: Expenses List or Member Detail */}
                <div className="lg:col-span-2">
                    {selectedMemberId ? (
                        <MemberDetail 
                            memberId={selectedMemberId} 
                            members={ledger.members}
                            expenses={expenses}
                            balances={settlements.balances}
                            onBack={() => setSelectedMemberId(null)}
                        />
                    ) : (
                        <div className="card">
                            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2 text-white">
                                <Receipt className="w-5 h-5 text-primary" /> Itemized Expenses
                            </h3>
                            {expenses.length === 0 ? (
                                <div className="text-center py-12 text-textMuted border border-dashed border-slate-700/80 rounded-xl">
                                    No expenses added yet. Click "Add Expense" above to record a bill.
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {expenses.map(exp => (
                                        <div key={exp.id} className="p-4 rounded-xl bg-background/60 border border-slate-700/60 hover:border-primary/40 transition-colors">
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <h4 className="font-semibold text-lg text-white">{exp.title}</h4>
                                                    <p className="text-sm text-textMuted">
                                                        Paid by <span className="font-medium text-primary">{ledger.members.find(m => m.id === exp.payer_id)?.name || 'Unknown'}</span>
                                                    </p>
                                                </div>
                                                <div className="text-xl font-black text-white">${parseFloat(exp.total_amount).toFixed(2)}</div>
                                            </div>
                                            <div className="mt-3 pt-3 border-t border-slate-700/50 text-xs text-textMuted flex flex-wrap items-center gap-2">
                                                <span className="font-medium text-slate-400">Sub-Group Split:</span>
                                                {exp.splits.map(s => (
                                                    <span key={s.member_id} className="bg-surface px-2.5 py-1 rounded-md text-slate-200 border border-slate-700 font-medium">
                                                        {ledger.members.find(m => m.id === s.member_id)?.name} (${parseFloat(s.share_amount).toFixed(2)})
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Modals */}
            {isExpenseModalOpen && (
                <ExpenseModal 
                    ledgerId={id} 
                    members={ledger.members} 
                    onClose={() => setExpenseModalOpen(false)}
                    onSuccess={() => {
                        setExpenseModalOpen(false);
                        fetchLedgerData();
                    }}
                />
            )}

            {isAddMemberModalOpen && (
                <AddMemberModal
                    isOpen={isAddMemberModalOpen}
                    ledgerId={id}
                    existingMembers={ledger.members}
                    onClose={() => setAddMemberModalOpen(false)}
                    onSuccess={() => {
                        fetchLedgerData();
                    }}
                />
            )}
        </div>
    );
};

export default LedgerDashboard;
