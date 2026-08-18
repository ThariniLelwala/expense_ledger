const db = require('../config/db');
const { simplifyDebts } = require('../utils/splitter');

exports.createExpense = async (req, res) => {
    const { ledger_id } = req.params;
    const { title, total_amount, payer_id, split_among } = req.body;
    // split_among should be an array of member_ids involved

    const client = await db.getClient();
    try {
        await client.query('BEGIN');
        
        const expenseRes = await client.query(
            'INSERT INTO expenses (ledger_id, title, total_amount, payer_id) VALUES ($1, $2, $3, $4) RETURNING *',
            [ledger_id, title, total_amount, payer_id]
        );
        const expense = expenseRes.rows[0];

        if (split_among && split_among.length > 0) {
            const share_amount = (total_amount / split_among.length).toFixed(2);
            for (const member_id of split_among) {
                await client.query(
                    'INSERT INTO expense_splits (expense_id, member_id, share_amount) VALUES ($1, $2, $3)',
                    [expense.id, member_id, share_amount]
                );
            }
        }

        await client.query('COMMIT');
        res.status(201).json(expense);
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Error creating expense:', err);
        res.status(500).json({ error: 'Server error creating expense: ' + err.message });
    } finally {
        client.release();
    }
};

exports.getLedgerExpenses = async (req, res) => {
    const { ledger_id } = req.params;
    try {
        const expensesRes = await db.query('SELECT * FROM expenses WHERE ledger_id = $1 ORDER BY created_at DESC', [ledger_id]);
        
        // Fetch splits for these expenses
        const expenseIds = expensesRes.rows.map(e => e.id);
        let splitsRes = { rows: [] };
        if (expenseIds.length > 0) {
            splitsRes = await db.query(`SELECT * FROM expense_splits WHERE expense_id = ANY($1::int[])`, [expenseIds]);
        }

        const expenses = expensesRes.rows.map(exp => {
            return {
                ...exp,
                splits: splitsRes.rows.filter(s => s.expense_id === exp.id)
            };
        });

        res.json(expenses);
    } catch (err) {
        console.error('Error fetching expenses:', err);
        res.status(500).json({ error: 'Server error fetching expenses: ' + err.message });
    }
};

exports.getSettlements = async (req, res) => {
    const { ledger_id } = req.params;
    try {
        const membersRes = await db.query(
            `SELECT lm.id, lm.ledger_id, lm.user_id, COALESCE(u.username, lm.name) AS name 
             FROM ledger_members lm 
             LEFT JOIN users u ON lm.user_id = u.id 
             WHERE lm.ledger_id = $1`,
            [ledger_id]
        );
        const expensesRes = await db.query('SELECT * FROM expenses WHERE ledger_id = $1', [ledger_id]);
        
        const expenseIds = expensesRes.rows.map(e => e.id);
        let splitsRes = { rows: [] };
        if (expenseIds.length > 0) {
            splitsRes = await db.query(`SELECT * FROM expense_splits WHERE expense_id = ANY($1::int[])`, [expenseIds]);
        }

        const result = simplifyDebts(membersRes.rows, expensesRes.rows, splitsRes.rows);
        res.json(result);
    } catch (err) {
        console.error('Error calculating settlements:', err);
        res.status(500).json({ error: 'Server error calculating settlements: ' + err.message });
    }
};
