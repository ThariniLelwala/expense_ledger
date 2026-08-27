import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getLedger, getExpenses, getMyExpenses, getSettlements, getMySummary, createLedger } from '../services/api';
import { Users, Receipt, ArrowRightLeft, Plus, UserPlus, UserCheck, TrendingUp, TrendingDown, CheckCircle2, ArrowUpRight, ArrowDownLeft, Shield, Lock, Link2, Check } from 'lucide-react';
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
    const [mySummary, setMySummary] = useState(null);
    const [viewMode, setViewMode] = useState('personal'); // 'personal' or 'group'
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [isExpenseModalOpen, setExpenseModalOpen] = useState(false);
    const [isAddMemberModalOpen, setAddMemberModalOpen] = useState(false);
    const [selectedMemberId, setSelectedMemberId] = useState(null);
    const [copiedMemberId, setCopiedMemberId] = useState(null);

    const handleCopyInvite = (e, member) => {
        e.stopPropagation();
        if (!member.invite_token) return;
        const url = `${window.location.origin}/guest/${member.invite_token}`;
        navigator.clipboard.writeText(url);
        setCopiedMemberId(member.id);
        setTimeout(() => setCopiedMemberId(null), 2000);
    };

    // Form state for creating ledger
    const [newLedgerTitle, setNewLedgerTitle] = useState('');
    const [newLedgerMembers, setNewLedgerMembers] = useState('');

    useEffect(() => {
        if (id) {
            fetchLedgerData();
        } else {
            setLoading(false);
        }
    }, [id, user]);

    const fetchLedgerData = async () => {
        try {
            setLoading(true);
            setError(null);
            const ledgerRes = await getLedger(id);
            setLedger(ledgerRes.data);

            if (user) {
                try {
                    // Fetch isolated personal summary & personal expenses
                    const [mySumRes, myExpRes] = await Promise.all([
                        getMySummary(id),
                        getMyExpenses(id)
                    ]);
                    setMySummary(mySumRes.data);
                    setExpenses(myExpRes.data);

                    // Fetch global settlements for math background, but filter for UI display
                    const stlRes = await getSettlements(id);
                    setSettlements(stlRes.data);
                } catch (e) {
                    console.log('User not a direct member or my-summary failed:', e);
                    setMySummary(null);
                    setViewMode('group');

                    const expRes = await getExpenses(id);
                    setExpenses(expRes.data);

                    const stlRes = await getSettlements(id);
                    setSettlements(stlRes.data);
                }
            } else {
                setMySummary(null);
                setViewMode('group');

                const expRes = await getExpenses(id);
                setExpenses(expRes.data);

                const stlRes = await getSettlements(id);
                setSettlements(stlRes.data);
            }
        } catch (err) {
            console.error('Error fetching ledger data:', err);
            setError(err.response?.data?.error || 'Failed to load ledger workspace');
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

    if (loading) return <div className="text-center py-20 text-textMuted animate-pulse">Loading workspace...</div>;
    
    if (error) {
        return (
            <div className="max-w-md mx-auto mt-16 card border-danger/40 bg-secondary/10 text-center py-12 px-6">
                <Lock className="w-12 h-12 text-danger mx-auto mb-4" />
                <h3 className="text-xl font-bold text-textMain mb-2">Access Denied</h3>
                <p className="text-textMuted text-sm mb-6">{error}</p>
                <button onClick={() => navigate('/dashboard')} className="btn-primary px-5 py-2.5">
                    Back to Dashboard
                </button>
            </div>
        );
    }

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
                    </div>

                    <button type="submit" className="btn-primary w-full flex justify-center items-center gap-2 mt-4 h-11">
                        <Plus className="w-5 h-5" /> Create Ledger
                    </button>
                </form>
            </div>
        );
    }

    const isMemberOfLedger = mySummary !== null;

    // Direct personal settlements filter (only transfers involving logged in user)
    const userSettlements = mySummary 
        ? settlements.settlements.filter(s => s.from_id === mySummary.member.id || s.to_id === mySummary.member.id)
        : settlements.settlements;

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Top Workspace Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-border/60 pb-6">
                <div>
                    <div className="flex items-center gap-3">
                        <h2 className="text-3xl font-bold text-textMain">{ledger.title}</h2>
                        {user && isMemberOfLedger && (
                            <span className="text-xs bg-primary/20 text-primary border border-primary/30 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1">
                                <Shield className="w-3 h-3" /> Personal Standing Active
                            </span>
                        )}
                    </div>
                    <p className="text-textMuted flex items-center gap-2 mt-1 text-sm">
                        <Users className="w-4 h-4 text-primary" /> {ledger.members.length} Trip Participants
                    </p>
                </div>
 
                <div className="flex flex-wrap items-center gap-3">
                    {user && isMemberOfLedger && (
                        <div className="flex p-1 bg-background rounded-xl border border-border text-xs font-semibold">
                            <button
                                onClick={() => setViewMode('personal')}
                                className={`px-3 py-1.5 rounded-lg transition-all ${viewMode === 'personal' ? 'bg-primary text-white shadow-md' : 'text-textMuted hover:text-textMain'}`}
                            >
                                Personal Standing
                            </button>
                            <button
                                onClick={() => setViewMode('group')}
                                className={`px-3 py-1.5 rounded-lg transition-all ${viewMode === 'group' ? 'bg-primary text-white shadow-md' : 'text-textMuted hover:text-textMain'}`}
                            >
                                Full Group Ledger
                            </button>
                        </div>
                    )}

                    <button 
                        onClick={() => setAddMemberModalOpen(true)} 
                        className="btn-secondary flex items-center gap-2 px-4 py-2.5 text-sm"
                    >
                        <UserPlus className="w-4 h-4 text-primary" /> Add Member
                    </button>
                    <button 
                        onClick={() => setExpenseModalOpen(true)} 
                        className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm"
                    >
                        <Plus className="w-5 h-5" /> Add Expense
                    </button>
                </div>
            </div>

            {/* Trip Participants Pills */}
            <div className="card p-4 bg-surface/50">
                <div className="flex justify-between items-center mb-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-textMuted flex items-center gap-2">
                        <Users className="w-4 h-4 text-primary" /> Trip Participants
                    </h3>
                    <button
                        onClick={() => setAddMemberModalOpen(true)}
                        className="text-xs text-primary hover:text-primaryHover font-medium flex items-center gap-1 transition-colors"
                    >
                        <Plus className="w-3.5 h-3.5" /> Invite / Add Member
                    </button>
                </div>
 
                <div className="flex flex-wrap gap-2">
                    {ledger.members.map(m => (
                        <div
                            key={m.id}
                            onClick={() => {
                                setSelectedMemberId(m.id);
                                setViewMode('group');
                            }}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-sm cursor-pointer transition-all ${
                                selectedMemberId === m.id
                                    ? 'bg-primary/10 border-primary text-primary font-semibold'
                                    : 'bg-background/80 border-border text-textMain hover:border-primary/50'
                            }`}
                        >
                            <div className="w-5 h-5 rounded-full bg-primary/30 text-primary flex items-center justify-center text-xs font-bold border border-primary/40">
                                {m.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="font-medium text-xs">{m.name}</span>
                                {m.username && m.username !== m.name && (
                                    <span className="text-[10px] text-textMuted font-normal">(@{m.username})</span>
                                )}
                            </div>
                            {m.user_id ? (
                                <span title={m.username ? `@${m.username} (Registered)` : "Registered Account"} className="text-primary text-xs"><UserCheck className="w-3.5 h-3.5" /></span>
                            ) : (
                                <div className="flex items-center gap-1">
                                    <span className="text-[10px] text-textMuted bg-secondary px-1.5 py-0.5 rounded border border-border">Guest</span>
                                    {m.invite_token && (
                                        <button
                                            onClick={(e) => handleCopyInvite(e, m)}
                                            className="text-[10px] text-primary hover:text-primaryHover bg-primary/10 hover:bg-primary/20 px-1.5 py-0.5 rounded border border-primary/20 flex items-center gap-0.5 transition-colors"
                                            title="Copy guest invite link"
                                        >
                                            {copiedMemberId === m.id ? (
                                                <span className="flex items-center gap-0.5 text-success"><Check className="w-3 h-3" /> Copied</span>
                                            ) : (
                                                <span className="flex items-center gap-0.5"><Link2 className="w-3 h-3" /> Link</span>
                                            )}
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* PERSONAL VIEW MODE */}
            {viewMode === 'personal' && mySummary ? (
                <div className="space-y-6 animate-in fade-in duration-300">
                    {/* Personalized Financial Standing Banner */}
                    <div className={`card p-6 border-l-4 ${
                        mySummary.net_balance > 0
                            ? 'bg-gradient-to-r from-success/10 via-surface to-surface border-l-success border-border'
                            : mySummary.net_balance < 0
                            ? 'bg-gradient-to-r from-danger/10 via-surface to-surface border-l-danger border-border'
                            : 'bg-surface border-l-textMuted border-border'
                    }`}>
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div className="flex items-center gap-4">
                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                                    mySummary.net_balance > 0
                                        ? 'bg-success/20 text-success border border-success/30'
                                        : mySummary.net_balance < 0
                                        ? 'bg-danger/20 text-danger border border-danger/30'
                                        : 'bg-secondary text-textMuted border border-border'
                                }`}>
                                    {mySummary.net_balance > 0 ? (
                                        <TrendingUp className="w-7 h-7" />
                                    ) : mySummary.net_balance < 0 ? (
                                        <TrendingDown className="w-7 h-7" />
                                    ) : (
                                        <CheckCircle2 className="w-7 h-7" />
                                    )}
                                </div>
                                <div>
                                    <div className="text-xs uppercase tracking-wider font-semibold text-textMuted">Your Personal Net Balance</div>
                                    <h3 className="text-3xl font-extrabold text-textMain mt-0.5">
                                        {mySummary.net_balance > 0 ? (
                                            <span className="text-success">You get back ${mySummary.net_balance.toFixed(2)}</span>
                                        ) : mySummary.net_balance < 0 ? (
                                            <span className="text-danger">You owe ${Math.abs(mySummary.net_balance).toFixed(2)}</span>
                                        ) : (
                                            <span className="text-textMain font-semibold">You are all settled up! 🎉</span>
                                        )}
                                    </h3>
                                    <p className="text-xs text-textMuted mt-1">
                                        Calculated automatically from your paid bills and split shares.
                                    </p>
                                </div>
                            </div>

                            {/* Summary Metric Chips */}
                            <div className="flex gap-3 text-sm">
                                <div className="bg-secondary/50 px-4 py-2.5 rounded-xl border border-border text-right">
                                    <span className="text-xs text-textMuted block">Paid Out of Pocket</span>
                                    <span className="font-bold text-textMain text-base">${mySummary.total_contributed.toFixed(2)}</span>
                                </div>
                                <div className="bg-secondary/50 px-4 py-2.5 rounded-xl border border-border text-right">
                                    <span className="text-xs text-textMuted block">Your Fair Share</span>
                                    <span className="font-bold text-textMain text-base">${mySummary.total_share.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Direct Action Cards: To Pay & To Collect */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* People You Need to Pay */}
                        <div className="card">
                            <h3 className="text-lg font-bold mb-4 text-textMain flex items-center gap-2">
                                <ArrowUpRight className="w-5 h-5 text-danger" /> People You Need to Pay
                            </h3>
                            {mySummary.to_pay.length === 0 ? (
                                <div className="p-4 rounded-xl bg-secondary/30 border border-border text-center text-sm text-textMuted">
                                    You don't owe money to anyone! 👍
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {mySummary.to_pay.map((item, idx) => (
                                        <div key={idx} className="p-4 rounded-xl bg-secondary/30 border border-danger/20 flex justify-between items-center">
                                            <div>
                                                <span className="text-xs text-textMuted block">Pay To</span>
                                                <span className="font-bold text-textMain text-base">{item.to}</span>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-xl font-black text-danger">${item.amount}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* People Who Owe You */}
                        <div className="card">
                            <h3 className="text-lg font-bold mb-4 text-textMain flex items-center gap-2">
                                <ArrowDownLeft className="w-5 h-5 text-success" /> People Who Owe You
                            </h3>
                            {mySummary.to_collect.length === 0 ? (
                                <div className="p-4 rounded-xl bg-secondary/30 border border-border text-center text-sm text-textMuted">
                                    No one owes you money right now.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {mySummary.to_collect.map((item, idx) => (
                                        <div key={idx} className="p-4 rounded-xl bg-secondary/30 border border-success/20 flex justify-between items-center">
                                            <div>
                                                <span className="text-xs text-textMuted block">Collect From</span>
                                                <span className="font-bold text-textMain text-base">{item.from}</span>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-xl font-black text-success">${item.amount}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Personalized Transaction Feed */}
                    <div className="card">
                        <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-textMain">
                            <Receipt className="w-5 h-5 text-primary" /> Your Relevant Expenses
                        </h3>
                        {expenses.length === 0 ? (
                            <div className="text-center py-10 text-textMuted border border-dashed border-border rounded-xl text-sm">
                                You are not involved in any recorded expenses yet.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {expenses.map(exp => {
                                    const isPayer = exp.payer_id === mySummary.member.id;
                                    const mySplit = exp.splits.find(s => s.member_id === mySummary.member.id);
                                    const shareAmount = mySplit ? parseFloat(mySplit.share_amount) : 0;
                                    const paidAmount = isPayer ? parseFloat(exp.total_amount) : 0;
                                    const netExp = exp.is_personal ? 0 : (paidAmount - shareAmount);

                                    return (
                                        <div key={exp.id} className="p-4 rounded-xl bg-secondary/30 border border-border hover:border-primary/40 transition-colors">
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-semibold text-lg text-textMain">{exp.title}</h4>
                                                        {exp.is_personal && (
                                                            <span className="text-[10px] bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                                                                <Lock className="w-3 h-3" /> Personal Solo
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-sm text-textMuted mt-0.5">
                                                        {isPayer ? (
                                                            <span className="text-success font-medium">You paid ${parseFloat(exp.total_amount).toFixed(2)}</span>
                                                        ) : (
                                                            <span>Paid by <strong className="text-primary">{ledger.members.find(m => m.id === exp.payer_id)?.name}</strong></span>
                                                        )}
                                                    </p>
                                                </div>

                                                <div className="text-right">
                                                    {exp.is_personal ? (
                                                        <div className="text-lg font-black text-textMuted">
                                                            ${parseFloat(exp.total_amount).toFixed(2)}
                                                        </div>
                                                    ) : (
                                                        <div className={`text-lg font-black ${netExp > 0 ? 'text-success' : netExp < 0 ? 'text-danger' : 'text-textMuted'}`}>
                                                            {netExp > 0 ? `+${netExp.toFixed(2)}` : netExp.toFixed(2)}
                                                        </div>
                                                    )}
                                                    <span className="text-xs text-textMuted block">Your share: ${shareAmount.toFixed(2)}</span>
                                                </div>
                                            </div>

                                            <div className="mt-3 pt-3 border-t border-border text-xs text-textMuted flex flex-wrap items-center gap-2">
                                                <span className="font-medium text-textMuted">
                                                    {exp.is_personal ? 'Expense Type:' : 'Sub-Group Split:'}
                                                </span>
                                                {exp.is_personal ? (
                                                    <span className="bg-secondary text-textMain px-2.5 py-0.5 rounded-md border border-border font-medium">
                                                        Solo Personal (No group debt impact)
                                                    </span>
                                                ) : (
                                                    exp.splits.map(s => (
                                                        <span key={s.member_id} className={`px-2 py-0.5 rounded-md border font-medium ${
                                                            s.member_id === mySummary.member.id 
                                                                ? 'bg-primary/10 border-primary text-primary font-bold' 
                                                                : 'bg-surface border-border text-textMuted'
                                                        }`}>
                                                            {ledger.members.find(m => m.id === s.member_id)?.name} (${parseFloat(s.share_amount).toFixed(2)})
                                                        </span>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                /* GLOBAL / MEMBER FILTER VIEW MODE */
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
                    {/* Left Column: Balances and Settlements */}
                    <div className="lg:col-span-1 space-y-6">
                        <div className="card bg-gradient-to-br from-surface to-secondary/30">
                            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2 text-textMain">
                                <ArrowRightLeft className="w-5 h-5 text-primary" /> Net Balances
                            </h3>
                            <div className="space-y-2.5">
                                {settlements.balances.map(b => (
                                    <div 
                                        key={b.member_id} 
                                        className="flex justify-between items-center p-3 rounded-lg bg-secondary/30 hover:bg-secondary/60 transition-colors cursor-pointer border border-border/30"
                                        onClick={() => setSelectedMemberId(b.member_id)}
                                    >
                                        <span className="font-medium text-textMain">{b.name}</span>
                                        <span className={`font-bold text-base ${b.net_balance > 0 ? 'text-success' : b.net_balance < 0 ? 'text-danger' : 'text-textMuted'}`}>
                                            {b.net_balance > 0 ? '+' : ''}{b.net_balance.toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="card">
                            <h3 className="text-xl font-semibold mb-4 text-textMain">Smart Settlement Cards</h3>
                            {userSettlements.length === 0 ? (
                                <p className="text-textMuted italic text-sm">No active settlements for you! 🎉</p>
                            ) : (
                                <div className="space-y-3">
                                    {userSettlements.map((s, idx) => (
                                        <div key={idx} className="flex flex-col gap-1 p-3.5 rounded-xl bg-secondary/30 border border-border">
                                            <div className="flex justify-between items-center text-sm">
                                                <span className="font-semibold text-danger">{s.from}</span>
                                                <ArrowRightLeft className="w-4 h-4 text-textMuted" />
                                                <span className="font-semibold text-success">{s.to}</span>
                                            </div>
                                            <div className="text-center font-extrabold text-xl mt-1 text-textMain">${s.amount}</div>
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
                                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2 text-textMain">
                                    <Receipt className="w-5 h-5 text-primary" /> Itemized Expenses
                                </h3>
                                {expenses.length === 0 ? (
                                    <div className="text-center py-12 text-textMuted border border-dashed border-border rounded-xl">
                                        No expenses added yet. Click "Add Expense" above to record a bill.
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {expenses.map(exp => (
                                            <div key={exp.id} className="p-4 rounded-xl bg-secondary/30 border border-border hover:border-primary/40 transition-colors">
                                                <div className="flex justify-between items-start mb-2">
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <h4 className="font-semibold text-lg text-textMain">{exp.title}</h4>
                                                            {exp.is_personal && (
                                                                <span className="text-[10px] bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                                                                    <Lock className="w-3 h-3" /> Personal Solo
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-sm text-textMuted mt-0.5">
                                                            Paid by <span className="font-medium text-primary">{ledger.members.find(m => m.id === exp.payer_id)?.name || 'Unknown'}</span>
                                                        </p>
                                                    </div>
                                                    <div className="text-xl font-black text-textMain">${parseFloat(exp.total_amount).toFixed(2)}</div>
                                                </div>
                                                <div className="mt-3 pt-3 border-t border-border text-xs text-textMuted flex flex-wrap items-center gap-2">
                                                    <span className="font-medium text-textMuted">
                                                        {exp.is_personal ? 'Expense Type:' : 'Sub-Group Split:'}
                                                    </span>
                                                    {exp.is_personal ? (
                                                        <span className="bg-secondary text-textMain px-2.5 py-0.5 rounded-md border border-border font-medium">
                                                            Solo Personal (No group debt impact)
                                                        </span>
                                                    ) : (
                                                        exp.splits.map(s => (
                                                            <span key={s.member_id} className="bg-secondary/50 px-2.5 py-1 rounded-md text-textMain border border-border font-medium">
                                                                {ledger.members.find(m => m.id === s.member_id)?.name} (${parseFloat(s.share_amount).toFixed(2)})
                                                            </span>
                                                        ))
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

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
