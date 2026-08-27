import React, { useState } from 'react';
import { ArrowLeft, Link2, Check, Sparkles } from 'lucide-react';

const MemberDetail = ({ memberId, members, expenses, balances, onBack }) => {
    const [copied, setCopied] = useState(false);
    const member = members.find(m => m.id === memberId);
    const memberBalance = balances.find(b => b.member_id === memberId)?.net_balance || 0;

    // Filter expenses where this member was involved (either paid or was part of the split)
    const involvedExpenses = expenses.filter(exp => 
        exp.payer_id === memberId || exp.splits.some(s => s.member_id === memberId)
    );

    const handleCopyInvite = () => {
        if (!member?.invite_token) return;
        navigator.clipboard.writeText(`${window.location.origin}/guest/${member.invite_token}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="card animate-in slide-in-from-right-4 duration-300">
            <button onClick={onBack} className="text-primary hover:text-primaryHover flex items-center gap-2 mb-6 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Back to Dashboard
            </button>
            
            <div className="flex justify-between items-end mb-6 pb-6 border-b border-border">
                <div>
                    <h2 className="text-2xl font-bold text-textMain">
                        {member?.name}'s Details
                        {member?.username && member?.username !== member?.name && (
                            <span className="text-sm font-normal text-textMuted ml-2">(@{member.username})</span>
                        )}
                    </h2>
                    <p className="text-textMuted mt-1">Transaction History & Summary</p>
                </div>
                <div className="text-right">
                    <div className="text-sm text-textMuted mb-1">Current Net Balance</div>
                    <div className={`text-3xl font-black ${memberBalance > 0 ? 'text-success' : memberBalance < 0 ? 'text-danger' : 'text-textMain'}`}>
                        {memberBalance > 0 ? '+' : ''}{memberBalance.toFixed(2)}
                    </div>
                </div>
            </div>

            {/* Guest Invite Link Banner */}
            {!member?.user_id && member?.invite_token && (
                <div className="mb-6 p-4 rounded-xl bg-primary/10 border border-primary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                        <div className="p-2 rounded-lg bg-primary/20 text-primary mt-0.5">
                            <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                            <span className="text-xs font-semibold text-primary uppercase tracking-wider block">Tokenized Guest Access</span>
                            <p className="text-xs text-textMuted mt-0.5">
                                Share this link with <strong>{member.name}</strong> to let them view balances and add expenses without an account.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleCopyInvite}
                        className="btn-primary text-xs py-2 px-3 flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-md"
                    >
                        {copied ? <><Check className="w-3.5 h-3.5" /> Link Copied!</> : <><Link2 className="w-3.5 h-3.5" /> Copy Invite Link</>}
                    </button>
                </div>
            )}

            <h3 className="text-lg font-semibold mb-4 text-textMain">Involved Expenses</h3>
            {involvedExpenses.length === 0 ? (
                <div className="text-center py-8 text-textMuted bg-secondary/30 rounded-lg border border-dashed border-border">
                    No transactions found for this member.
                </div>
            ) : (
                <div className="space-y-4">
                    {involvedExpenses.map(exp => {
                        const paid = exp.payer_id === memberId;
                        const split = exp.splits.find(s => s.member_id === memberId);
                        const owed = split ? parseFloat(split.share_amount) : 0;
                        const totalPaid = paid ? parseFloat(exp.total_amount) : 0;
                        
                        const netForThisExpense = totalPaid - owed;

                        return (
                            <div key={exp.id} className="p-4 rounded-xl bg-secondary/30 border border-border hover:bg-secondary/60 transition-colors">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <h4 className="font-semibold text-lg text-textMain">{exp.title}</h4>
                                        <p className="text-sm text-textMuted">
                                            {paid ? 'You paid' : `${members.find(m => m.id === exp.payer_id)?.name} paid`} ${parseFloat(exp.total_amount).toFixed(2)}
                                        </p>
                                    </div>
                                    <div className={`font-bold flex items-center gap-1 ${netForThisExpense > 0 ? 'text-success' : netForThisExpense < 0 ? 'text-danger' : 'text-textMuted'}`}>
                                        {netForThisExpense > 0 ? '+' : ''}{netForThisExpense.toFixed(2)}
                                    </div>
                                </div>
                                <div className="flex gap-4 text-sm bg-surface p-2 rounded-lg border border-border">
                                    <div className="flex-1 flex flex-col">
                                        <span className="text-textMuted text-xs">Share (Owed)</span>
                                        <span className="font-medium text-danger">-${owed.toFixed(2)}</span>
                                    </div>
                                    <div className="w-px bg-border"></div>
                                    <div className="flex-1 flex flex-col">
                                        <span className="text-textMuted text-xs">Paid Out</span>
                                        <span className="font-medium text-success">+${totalPaid.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default MemberDetail;
