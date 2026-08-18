import React from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';

const MemberDetail = ({ memberId, members, expenses, balances, onBack }) => {
    const member = members.find(m => m.id === memberId);
    const memberBalance = balances.find(b => b.member_id === memberId)?.net_balance || 0;

    // Filter expenses where this member was involved (either paid or was part of the split)
    const involvedExpenses = expenses.filter(exp => 
        exp.payer_id === memberId || exp.splits.some(s => s.member_id === memberId)
    );

    return (
        <div className="card animate-in slide-in-from-right-4 duration-300">
            <button onClick={onBack} className="text-primary hover:text-primaryHover flex items-center gap-2 mb-6 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Back to Dashboard
            </button>
            
            <div className="flex justify-between items-end mb-6 pb-6 border-b border-slate-700/50">
                <div>
                    <h2 className="text-2xl font-bold text-white">{member?.name}'s Details</h2>
                    <p className="text-textMuted mt-1">Transaction History & Summary</p>
                </div>
                <div className="text-right">
                    <div className="text-sm text-textMuted mb-1">Current Net Balance</div>
                    <div className={`text-3xl font-black ${memberBalance > 0 ? 'text-success' : memberBalance < 0 ? 'text-danger' : 'text-textMain'}`}>
                        {memberBalance > 0 ? '+' : ''}{memberBalance.toFixed(2)}
                    </div>
                </div>
            </div>

            <h3 className="text-lg font-semibold mb-4 text-slate-300">Involved Expenses</h3>
            {involvedExpenses.length === 0 ? (
                <div className="text-center py-8 text-textMuted bg-background/50 rounded-lg border border-dashed border-slate-700">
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
                            <div key={exp.id} className="p-4 rounded-xl bg-background/80 border border-slate-700/50 hover:bg-slate-800 transition-colors">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <h4 className="font-semibold text-lg text-white">{exp.title}</h4>
                                        <p className="text-sm text-textMuted">
                                            {paid ? 'You paid' : `${members.find(m => m.id === exp.payer_id)?.name} paid`} ${parseFloat(exp.total_amount).toFixed(2)}
                                        </p>
                                    </div>
                                    <div className={`font-bold flex items-center gap-1 ${netForThisExpense > 0 ? 'text-success' : netForThisExpense < 0 ? 'text-danger' : 'text-textMuted'}`}>
                                        {netForThisExpense > 0 ? '+' : ''}{netForThisExpense.toFixed(2)}
                                    </div>
                                </div>
                                <div className="flex gap-4 text-sm bg-surface p-2 rounded-lg border border-slate-700">
                                    <div className="flex-1 flex flex-col">
                                        <span className="text-textMuted text-xs">Share (Owed)</span>
                                        <span className="font-medium text-danger">-${owed.toFixed(2)}</span>
                                    </div>
                                    <div className="w-px bg-slate-700"></div>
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
