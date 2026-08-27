import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getGuestLedger, createGuestExpense } from '../services/api';
import { 
    Users, Receipt, ArrowRightLeft, Plus, CheckCircle2, ArrowUpRight, 
    ArrowDownLeft, Shield, Lock, Sparkles, RefreshCw, X, AlertCircle 
} from 'lucide-react';

const GuestLedgerView = () => {
    const { token } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);

    // Expense Form State
    const [expenseTitle, setExpenseTitle] = useState('');
    const [expenseAmount, setExpenseAmount] = useState('');
    const [payerId, setPayerId] = useState('');
    const [splitAmong, setSplitAmong] = useState([]);
    const [isPersonal, setIsPersonal] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');

    const fetchData = async () => {
        try {
            setLoading(true);
            setError(null);
            const res = await getGuestLedger(token);
            setData(res.data);
            if (res.data.guest) {
                setPayerId(res.data.guest.id);
                setSplitAmong(res.data.members.map(m => m.id));
            }
        } catch (err) {
            console.error('Error loading guest ledger:', err);
            setError(err.response?.data?.error || 'Invalid or expired invite link.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token) {
            fetchData();
        }
    }, [token]);

    const handleToggleSplitMember = (memberId) => {
        if (isPersonal) return;
        setSplitAmong(prev => 
            prev.includes(memberId) 
                ? prev.filter(id => id !== memberId) 
                : [...prev, memberId]
        );
    };

    const handlePersonalToggle = (e) => {
        const checked = e.target.checked;
        setIsPersonal(checked);
        if (checked) {
            setSplitAmong([parseInt(payerId)]);
        } else if (data?.members) {
            setSplitAmong(data.members.map(m => m.id));
        }
    };

    const handleCreateExpense = async (e) => {
        e.preventDefault();
        setFormError('');

        if (!expenseTitle.trim()) {
            setFormError('Please enter an expense title.');
            return;
        }
        const amt = parseFloat(expenseAmount);
        if (isNaN(amt) || amt <= 0) {
            setFormError('Please enter a valid amount greater than 0.');
            return;
        }
        if (!isPersonal && splitAmong.length === 0) {
            setFormError('Please select at least one person to split with.');
            return;
        }

        setSubmitting(true);
        try {
            await createGuestExpense(token, {
                title: expenseTitle.trim(),
                total_amount: amt,
                payer_id: parseInt(payerId),
                split_among: isPersonal ? [parseInt(payerId)] : splitAmong,
                is_personal: isPersonal
            });
            setIsAddExpenseOpen(false);
            setExpenseTitle('');
            setExpenseAmount('');
            setIsPersonal(false);
            fetchData();
        } catch (err) {
            console.error('Error adding expense:', err);
            setFormError(err.response?.data?.error || 'Failed to submit expense.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <RefreshCw className="w-8 h-8 text-primary animate-spin" />
                <p className="text-sm font-medium text-textMuted">Loading guest trip workspace...</p>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="max-w-lg mx-auto card text-center py-12 px-6 mt-8 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-danger/10 text-danger flex items-center justify-center mx-auto border border-danger/30">
                    <AlertCircle className="w-7 h-7" />
                </div>
                <h2 className="text-2xl font-bold text-textMain">Invite Link Not Found</h2>
                <p className="text-sm text-textMuted">
                    {error || 'This invite link may have expired or is invalid. Please contact the trip organizer for an updated link.'}
                </p>
                <Link to="/dashboard" className="btn-primary inline-flex items-center gap-2 mt-4 text-sm px-5 py-2.5">
                    Go to Home
                </Link>
            </div>
        );
    }

    const { ledger, guest, members, my_summary, expenses } = data;
    const netBalance = my_summary?.net_balance || 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Guest Banner & Trip Header */}
            <div className="card bg-gradient-to-br from-surface to-secondary/30 border border-border">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="bg-primary/20 text-primary text-xs font-semibold px-2.5 py-1 rounded-md border border-primary/30 flex items-center gap-1">
                                <Sparkles className="w-3 h-3" /> Guest Portal
                            </span>
                            <span className="text-xs text-textMuted">
                                Participating as <strong className="text-textMain">{guest.name}</strong>
                            </span>
                        </div>
                        <h1 className="text-2xl md:text-3xl font-extrabold text-textMain">{ledger.title}</h1>
                        <p className="text-xs text-textMuted mt-1">
                            {members.length} trip members • No login required
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={fetchData}
                            className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5"
                            title="Refresh data"
                        >
                            <RefreshCw className="w-3.5 h-3.5" /> Refresh
                        </button>
                        <button
                            onClick={() => {
                                setPayerId(guest.id);
                                setSplitAmong(members.map(m => m.id));
                                setFormError('');
                                setIsAddExpenseOpen(true);
                            }}
                            className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5 shadow-lg shadow-primary/20"
                        >
                            <Plus className="w-4 h-4" /> Add Expense
                        </button>
                    </div>
                </div>

                {/* Trip Members Bar */}
                <div className="mt-5 pt-4 border-t border-border flex flex-wrap items-center gap-2">
                    <span className="text-xs text-textMuted mr-1">Trip Participants:</span>
                    {members.map(m => (
                        <div 
                            key={m.id}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs ${
                                m.id === guest.id
                                    ? 'bg-primary/15 border-primary text-primary font-semibold'
                                    : 'bg-background/80 border-border text-textMain'
                            }`}
                        >
                            <div className="w-4 h-4 rounded-full bg-primary/30 text-primary flex items-center justify-center text-[10px] font-bold">
                                {m.name.charAt(0).toUpperCase()}
                            </div>
                            <span>{m.name}</span>
                            {m.id === guest.id && <span className="text-[10px] opacity-75">(You)</span>}
                        </div>
                    ))}
                </div>
            </div>

            {/* Guest Personal Financial Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Net Standing Card */}
                <div className="card flex flex-col justify-between bg-surface border-border">
                    <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-textMuted">Your Net Balance</span>
                        {netBalance > 0 ? (
                            <ArrowDownLeft className="w-5 h-5 text-success" />
                        ) : netBalance < 0 ? (
                            <ArrowUpRight className="w-5 h-5 text-danger" />
                        ) : (
                            <CheckCircle2 className="w-5 h-5 text-primary" />
                        )}
                    </div>
                    <div>
                        <div className={`text-3xl font-black ${netBalance > 0 ? 'text-success' : netBalance < 0 ? 'text-danger' : 'text-textMain'}`}>
                            {netBalance > 0 ? `+$${netBalance.toFixed(2)}` : netBalance < 0 ? `-$${Math.abs(netBalance).toFixed(2)}` : '$0.00'}
                        </div>
                        <p className="text-xs text-textMuted mt-1">
                            {netBalance > 0 
                                ? 'Overall surplus — you are owed money back' 
                                : netBalance < 0 
                                ? 'Overall balance — you owe money to the group' 
                                : 'All settled up! Perfect balance.'}
                        </p>
                    </div>
                </div>

                {/* What You Paid Out */}
                <div className="card flex flex-col justify-between bg-surface border-border">
                    <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-textMuted">Total You Paid Out</span>
                        <Receipt className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                        <div className="text-2xl font-bold text-textMain">
                            ${(my_summary?.total_contributed || 0).toFixed(2)}
                        </div>
                        <p className="text-xs text-textMuted mt-1">Direct out-of-pocket payments by you</p>
                    </div>
                </div>

                {/* Your Fair Share */}
                <div className="card flex flex-col justify-between bg-surface border-border">
                    <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-textMuted">Your Fair Share</span>
                        <Users className="w-5 h-5 text-textMuted" />
                    </div>
                    <div>
                        <div className="text-2xl font-bold text-textMain">
                            ${(my_summary?.total_share || 0).toFixed(2)}
                        </div>
                        <p className="text-xs text-textMuted mt-1">Your portion of shared group expenses</p>
                    </div>
                </div>
            </div>

            {/* Settle Up Recommendations */}
            <div className="card bg-surface border-border">
                <h3 className="text-base font-bold text-textMain mb-3 flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-primary" /> Settle-Up Action Items
                </h3>

                {(!my_summary?.my_settlements || my_summary.my_settlements.length === 0) ? (
                    <div className="p-4 rounded-xl bg-secondary/40 border border-border text-center text-xs text-textMuted flex items-center justify-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-success" /> You have no active debts with anyone on this trip!
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {my_summary.to_pay.map((s, idx) => (
                            <div key={`pay-${idx}`} className="p-3.5 rounded-xl bg-danger/10 border border-danger/20 flex items-center justify-between">
                                <div>
                                    <span className="text-xs text-danger font-semibold uppercase tracking-wider block">You Owe</span>
                                    <span className="text-sm font-bold text-textMain">{s.to}</span>
                                </div>
                                <div className="text-right font-black text-lg text-danger">
                                    ${parseFloat(s.amount).toFixed(2)}
                                </div>
                            </div>
                        ))}

                        {my_summary.to_collect.map((s, idx) => (
                            <div key={`col-${idx}`} className="p-3.5 rounded-xl bg-success/10 border border-success/20 flex items-center justify-between">
                                <div>
                                    <span className="text-xs text-success font-semibold uppercase tracking-wider block">Owes You</span>
                                    <span className="text-sm font-bold text-textMain">{s.from}</span>
                                </div>
                                <div className="text-right font-black text-lg text-success">
                                    +${parseFloat(s.amount).toFixed(2)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Trip Expenses Table / List */}
            <div className="card bg-surface border-border">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-base font-bold text-textMain flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-primary" /> Trip Expenses & Bills
                    </h3>
                    <span className="text-xs text-textMuted">{expenses.length} total entries</span>
                </div>

                {expenses.length === 0 ? (
                    <div className="p-8 text-center text-xs text-textMuted bg-secondary/30 rounded-xl border border-dashed border-border">
                        No expenses recorded yet. Click "+ Add Expense" above to record a bill.
                    </div>
                ) : (
                    <div className="divide-y divide-border">
                        {expenses.map(exp => {
                            const paidByGuest = exp.payer_id === guest.id;
                            const payerName = members.find(m => m.id === exp.payer_id)?.name || 'Unknown';
                            const guestSplit = exp.splits?.find(s => s.member_id === guest.id);

                            return (
                                <div key={exp.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-secondary/20 rounded-lg px-2 transition-colors">
                                    <div className="flex items-start gap-3">
                                        <div className={`p-2 rounded-lg mt-0.5 ${paidByGuest ? 'bg-primary/20 text-primary' : 'bg-secondary text-textMuted'}`}>
                                            <Receipt className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-semibold text-textMain">{exp.title}</h4>
                                            <p className="text-xs text-textMuted mt-0.5">
                                                Paid by <strong className="text-textMain">{paidByGuest ? 'You' : payerName}</strong>
                                                {' • '}
                                                {new Date(exp.created_at).toLocaleDateString()}
                                                {exp.is_personal && (
                                                    <span className="ml-2 text-[10px] text-primary bg-primary/10 px-1.5 py-0.5 rounded border border-primary/30">Personal</span>
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between sm:justify-end gap-4">
                                        <div className="text-left sm:text-right">
                                            <span className="text-xs text-textMuted block">Total</span>
                                            <span className="text-sm font-bold text-textMain">${parseFloat(exp.total_amount).toFixed(2)}</span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xs text-textMuted block">Your Share</span>
                                            <span className={`text-sm font-semibold ${guestSplit ? 'text-primary' : 'text-textMuted'}`}>
                                                {guestSplit ? `$${parseFloat(guestSplit.share_amount).toFixed(2)}` : '$0.00'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Account Creation Promotion */}
            <div className="card bg-secondary/40 border-dashed border-border text-center py-6">
                <h4 className="text-sm font-bold text-textMain mb-1">Want to create your own trip ledgers?</h4>
                <p className="text-xs text-textMuted mb-3 max-w-md mx-auto">
                    Sign up for free to organize group events, track receipts, and invite your friends.
                </p>
                <Link to="/dashboard" className="btn-secondary text-xs py-1.5 px-4 inline-flex items-center gap-1.5">
                    Explore LedgerSync
                </Link>
            </div>

            {/* Add Expense Modal */}
            {isAddExpenseOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in">
                    <div className="bg-surface rounded-2xl shadow-2xl w-full max-w-md border border-border overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="flex justify-between items-center p-4 border-b border-border bg-secondary/40">
                            <h2 className="text-lg font-bold text-textMain flex items-center gap-2">
                                <Plus className="w-4 h-4 text-primary" /> Add Expense to {ledger.title}
                            </h2>
                            <button onClick={() => setIsAddExpenseOpen(false)} className="text-textMuted hover:text-textMain p-1">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateExpense} className="p-6 space-y-4 overflow-y-auto">
                            {formError && (
                                <div className="p-3 rounded-lg bg-danger/20 border border-danger/40 text-danger text-xs">
                                    {formError}
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">
                                    Expense Title
                                </label>
                                <input
                                    type="text"
                                    className="input-field"
                                    placeholder="e.g. Lunch or Gas Refill"
                                    value={expenseTitle}
                                    onChange={(e) => setExpenseTitle(e.target.value)}
                                    autoFocus
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">
                                    Total Amount ($)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    className="input-field text-xl font-bold text-primary"
                                    placeholder="0.00"
                                    value={expenseAmount}
                                    onChange={(e) => setExpenseAmount(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">
                                    Who Paid?
                                </label>
                                <select
                                    className="input-field"
                                    value={payerId}
                                    onChange={(e) => {
                                        const newPayer = parseInt(e.target.value);
                                        setPayerId(newPayer);
                                        if (isPersonal) setSplitAmong([newPayer]);
                                    }}
                                >
                                    {members.map(m => (
                                        <option key={m.id} value={m.id}>
                                            {m.name} {m.id === guest.id ? '(You)' : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Personal expense checkbox */}
                            <div 
                                className="p-3 rounded-xl bg-background border border-border flex items-center justify-between cursor-pointer"
                                onClick={() => handlePersonalToggle({ target: { checked: !isPersonal } })}
                            >
                                <div className="flex items-center gap-2.5">
                                    <Lock className="w-4 h-4 text-primary" />
                                    <div>
                                        <span className="text-xs font-semibold text-textMain block">Personal Expense</span>
                                        <span className="text-[10px] text-textMuted block">Keep out of shared settlements</span>
                                    </div>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={isPersonal}
                                    onChange={handlePersonalToggle}
                                    onClick={(e) => e.stopPropagation()}
                                    className="w-4 h-4 text-primary rounded border-border focus:ring-primary"
                                />
                            </div>

                            {/* Split members */}
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-2">
                                    {isPersonal ? 'Split Target (Solo)' : 'Split Among (Select Sub-Group)'}
                                </label>
                                {isPersonal ? (
                                    <div className="p-2.5 rounded-lg bg-secondary border border-primary/40 text-xs text-primary font-medium flex items-center gap-2">
                                        <Shield className="w-3.5 h-3.5" /> Assigned only to {members.find(m => m.id === parseInt(payerId))?.name || 'payer'}.
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-2">
                                        {members.map(m => {
                                            const isSelected = splitAmong.includes(m.id);
                                            return (
                                                <div
                                                    key={m.id}
                                                    onClick={() => handleToggleSplitMember(m.id)}
                                                    className={`p-2.5 rounded-lg border cursor-pointer flex items-center gap-2 text-xs transition-all ${
                                                        isSelected
                                                            ? 'bg-primary/10 border-primary text-primary font-semibold'
                                                            : 'bg-background border-border text-textMuted hover:border-primary/50'
                                                    }`}
                                                >
                                                    <div className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${isSelected ? 'bg-primary border-primary' : 'border-border bg-surface'}`}>
                                                        {isSelected && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>}
                                                    </div>
                                                    <span className="truncate">{m.name} {m.id === guest.id ? '(You)' : ''}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="btn-primary w-full mt-4 h-11 text-sm font-semibold flex items-center justify-center gap-2"
                            >
                                {submitting ? 'Submitting...' : 'Save Expense'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GuestLedgerView;
