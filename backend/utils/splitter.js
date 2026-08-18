/**
 * Calculates debt simplification / net balances.
 * 
 * @param {Array} members - Array of member objects [{ id: 1, name: 'Alice' }, ...]
 * @param {Array} expenses - Array of expense objects [{ id: 1, payer_id: 1, total_amount: 100, is_personal: false }, ...]
 * @param {Array} splits - Array of split objects [{ expense_id: 1, member_id: 2, share_amount: 50 }, ...]
 * @returns {Object} - Object containing balances and settlement instructions
 */
function simplifyDebts(members, expenses, splits) {
    const balances = {}; // { member_id: net_balance }
    const memberMap = {};

    members.forEach(m => {
        balances[m.id] = 0;
        memberMap[m.id] = m.name;
    });

    // Group shared expenses only (exclude personal solo expenses from group debt matrix)
    const sharedExpenses = expenses.filter(e => !e.is_personal);
    const sharedExpenseIds = new Set(sharedExpenses.map(e => e.id));
    const sharedSplits = splits.filter(s => sharedExpenseIds.has(s.expense_id));

    // Add what each member paid for group expenses (they are owed this amount)
    sharedExpenses.forEach(exp => {
        if (exp.payer_id && balances[exp.payer_id] !== undefined) {
            balances[exp.payer_id] += parseFloat(exp.total_amount);
        }
    });

    // Subtract what each member's share is for group expenses (they owe this amount)
    sharedSplits.forEach(split => {
        if (balances[split.member_id] !== undefined) {
            balances[split.member_id] -= parseFloat(split.share_amount);
        }
    });

    const debtors = [];
    const creditors = [];

    // Separate into who owes (negative balance) and who is owed (positive balance)
    for (const [id, balance] of Object.entries(balances)) {
        if (balance < -0.01) debtors.push({ id: parseInt(id), amount: -balance });
        else if (balance > 0.01) creditors.push({ id: parseInt(id), amount: balance });
    }

    // Sort by amount descending
    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const settlements = [];
    let i = 0; // debtors index
    let j = 0; // creditors index

    while (i < debtors.length && j < creditors.length) {
        const debtor = debtors[i];
        const creditor = creditors[j];

        const settledAmount = Math.min(debtor.amount, creditor.amount);

        settlements.push({
            from: memberMap[debtor.id],
            from_id: debtor.id,
            to: memberMap[creditor.id],
            to_id: creditor.id,
            amount: settledAmount.toFixed(2)
        });

        debtor.amount -= settledAmount;
        creditor.amount -= settledAmount;

        if (debtor.amount < 0.01) i++;
        if (creditor.amount < 0.01) j++;
    }

    return {
        balances: Object.keys(balances).map(id => ({
            member_id: parseInt(id),
            name: memberMap[id],
            net_balance: parseFloat(balances[id].toFixed(2))
        })),
        settlements
    };
}

module.exports = { simplifyDebts };
