import React, { useState } from 'react';
import { X, UserCheck, Shield, Lock } from 'lucide-react';
import { createExpense } from '../services/api';

const ExpenseModal = ({ ledgerId, members, onClose, onSuccess }) => {
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [payerId, setPayerId] = useState(members[0]?.id || '');
    const [splitAmong, setSplitAmong] = useState(members.map(m => m.id)); // Default all selected
    const [isPersonal, setIsPersonal] = useState(false);
    const [loading, setLoading] = useState(false);

    const toggleMember = (id) => {
        if (isPersonal) return;
        setSplitAmong(prev => 
            prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
        );
    };

    const handlePersonalToggle = (e) => {
        const checked = e.target.checked;
        setIsPersonal(checked);
        if (checked) {
            setSplitAmong([parseInt(payerId)]);
        } else {
            setSplitAmong(members.map(m => m.id));
        }
    };

    const handlePayerChange = (e) => {
        const newPayerId = parseInt(e.target.value);
        setPayerId(newPayerId);
        if (isPersonal) {
            setSplitAmong([newPayerId]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const selectedPayerId = parseInt(payerId);
        const finalSplits = isPersonal ? [selectedPayerId] : splitAmong;

        if (!title.trim() || !amount || !selectedPayerId || finalSplits.length === 0) {
            alert('Please fill all required fields and select at least one person to split with.');
            return;
        }

        setLoading(true);
        try {
            await createExpense(ledgerId, {
                title: title.trim(),
                total_amount: parseFloat(amount),
                payer_id: selectedPayerId,
                split_among: finalSplits,
                is_personal: isPersonal
            });
            onSuccess();
        } catch (err) {
            console.error(err);
            alert('Failed to add expense');
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-surface rounded-2xl shadow-2xl w-full max-w-md border border-slate-700/80 overflow-hidden flex flex-col max-h-[90vh]">
                <div className="flex justify-between items-center p-4 border-b border-slate-700/50 bg-slate-800/40">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        Add Expense
                    </h2>
                    <button onClick={onClose} className="text-textMuted hover:text-white transition-colors p-1">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                
                <div className="p-6 overflow-y-auto flex-1">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">Expense Title</label>
                            <input 
                                type="text" 
                                className="input-field" 
                                placeholder="e.g. Dinner at Mario's or Personal Souvenir"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                autoFocus
                            />
                        </div>
                        
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">Total Amount ($)</label>
                            <input 
                                type="number" 
                                step="0.01"
                                className="input-field text-xl font-bold text-primary" 
                                placeholder="0.00"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-1">Who Paid?</label>
                            <select 
                                className="input-field"
                                value={payerId}
                                onChange={handlePayerChange}
                            >
                                {members.map(m => (
                                    <option key={m.id} value={m.id}>{m.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Personal Expense Toggle */}
                        <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/80 flex items-center justify-between cursor-pointer" onClick={() => handlePersonalToggle({ target: { checked: !isPersonal } })}>
                            <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isPersonal ? 'bg-primary/20 text-primary border border-primary/40' : 'bg-slate-800 text-textMuted'}`}>
                                    <Lock className="w-4 h-4" />
                                </div>
                                <div>
                                    <span className="text-sm font-semibold text-white block">Personal Expense (Only for me)</span>
                                    <span className="text-[11px] text-textMuted block">Keep isolated from group debt settlements</span>
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={isPersonal}
                                onChange={handlePersonalToggle}
                                onClick={(e) => e.stopPropagation()}
                                className="w-4 h-4 text-primary rounded border-slate-700 focus:ring-primary"
                            />
                        </div>

                        {/* Sub-Group Selection */}
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-textMuted mb-2">
                                {isPersonal ? 'Split Target (Solo Personal)' : 'Split Among (Select Sub-Group)'}
                            </label>
                            {isPersonal ? (
                                <div className="p-3 rounded-lg bg-slate-900 border border-primary/40 text-xs text-primary font-medium flex items-center gap-2">
                                    <Shield className="w-4 h-4" /> Solo personal expense—only assigned to {members.find(m => m.id === parseInt(payerId))?.name || 'payer'}.
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    {members.map(m => {
                                        const isSelected = splitAmong.includes(m.id);
                                        return (
                                            <div 
                                                key={m.id}
                                                onClick={() => toggleMember(m.id)}
                                                className={`p-2.5 rounded-lg border cursor-pointer flex items-center gap-2 transition-all duration-200 text-xs ${
                                                    isSelected 
                                                        ? 'bg-primary/20 border-primary text-white font-medium' 
                                                        : 'bg-background border-slate-700/80 text-textMuted hover:border-slate-500'
                                                }`}
                                            >
                                                <div className={`w-4 h-4 rounded shadow-inner flex items-center justify-center border ${isSelected ? 'bg-primary border-primary' : 'border-slate-600 bg-surface'}`}>
                                                    {isSelected && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>}
                                                </div>
                                                {m.name}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading}
                            className="btn-primary w-full mt-4 h-11 text-base font-semibold"
                        >
                            {loading ? 'Saving...' : 'Save Expense'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ExpenseModal;
