import React, { useState } from 'react';
import { X } from 'lucide-react';
import { createExpense } from '../services/api';

const ExpenseModal = ({ ledgerId, members, onClose, onSuccess }) => {
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [payerId, setPayerId] = useState(members[0]?.id || '');
    const [splitAmong, setSplitAmong] = useState(members.map(m => m.id)); // Default all selected
    const [loading, setLoading] = useState(false);

    const toggleMember = (id) => {
        setSplitAmong(prev => 
            prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!title || !amount || !payerId || splitAmong.length === 0) {
            alert('Please fill all fields and select at least one person to split with.');
            return;
        }

        setLoading(true);
        try {
            await createExpense(ledgerId, {
                title,
                total_amount: parseFloat(amount),
                payer_id: parseInt(payerId),
                split_among: splitAmong
            });
            onSuccess();
        } catch (err) {
            console.error(err);
            alert('Failed to add expense');
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-surface rounded-xl shadow-2xl w-full max-w-md border border-slate-700 overflow-hidden flex flex-col max-h-[90vh]">
                <div className="flex justify-between items-center p-4 border-b border-slate-700/50 bg-slate-800/50">
                    <h2 className="text-xl font-bold">Add New Expense</h2>
                    <button onClick={onClose} className="text-textMuted hover:text-white transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="p-6 overflow-y-auto flex-1">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-textMuted mb-1">Expense Title</label>
                            <input 
                                type="text" 
                                className="input-field" 
                                placeholder="e.g. Dinner at Mario's"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                autoFocus
                            />
                        </div>
                        
                        <div>
                            <label className="block text-sm font-medium text-textMuted mb-1">Total Amount ($)</label>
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
                            <label className="block text-sm font-medium text-textMuted mb-1">Who Paid?</label>
                            <select 
                                className="input-field"
                                value={payerId}
                                onChange={(e) => setPayerId(e.target.value)}
                            >
                                {members.map(m => (
                                    <option key={m.id} value={m.id}>{m.name}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-textMuted mb-2">Split Among (Select Sub-Group)</label>
                            <div className="grid grid-cols-2 gap-2">
                                {members.map(m => {
                                    const isSelected = splitAmong.includes(m.id);
                                    return (
                                        <div 
                                            key={m.id}
                                            onClick={() => toggleMember(m.id)}
                                            className={`p-2 rounded-lg border cursor-pointer flex items-center gap-2 transition-all duration-200 ${
                                                isSelected 
                                                    ? 'bg-primary/20 border-primary text-primary font-medium' 
                                                    : 'bg-background border-slate-700 text-textMuted hover:border-slate-500'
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
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading}
                            className="btn-primary w-full mt-4 h-12 text-lg"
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
