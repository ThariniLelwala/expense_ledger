const db = require('../config/db');
const { simplifyDebts } = require('../utils/splitter');

exports.createExpense = async (req, res) => {
    const { ledger_id } = req.params;
    const { title, total_amount, payer_id, split_among, is_personal } = req.body;
    const userId = req.user.id;

    // Verify ledger membership
    try {
        const memberCheck = await db.query(
            'SELECT 1 FROM ledger_members WHERE ledger_id = $1 AND user_id = $2',
            [ledger_id, userId]
        );
        if (memberCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Access denied: You are not involved in this ledger.' });
        }
    } catch (err) {
        console.error('Error verifying membership:', err);
        return res.status(500).json({ error: 'Server error verifying membership: ' + err.message });
    }

    const isPersonalExpense = Boolean(is_personal);
    const finalSplitAmong = isPersonalExpense ? [payer_id] : (split_among || []);

    const client = await db.getClient();
    try {
        await client.query('BEGIN');
        
        const expenseRes = await client.query(
            'INSERT INTO expenses (ledger_id, title, total_amount, payer_id, is_personal) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [ledger_id, title, total_amount, payer_id, isPersonalExpense]
        );
        const expense = expenseRes.rows[0];

        if (finalSplitAmong && finalSplitAmong.length > 0) {
            const share_amount = (total_amount / finalSplitAmong.length).toFixed(2);
            for (const member_id of finalSplitAmong) {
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
    const userId = req.user.id;

    try {
        const mRes = await db.query('SELECT id FROM ledger_members WHERE ledger_id = $1 AND user_id = $2', [ledger_id, userId]);
        if (mRes.rows.length === 0) {
            return res.status(403).json({ error: 'Access denied: You are not involved in this ledger.' });
        }
        const memberId = mRes.rows[0].id;

        const expensesRes = await db.query('SELECT * FROM expenses WHERE ledger_id = $1 ORDER BY created_at DESC', [ledger_id]);
        
        // Fetch splits for these expenses
        const expenseIds = expensesRes.rows.map(e => e.id);
        let splitsRes = { rows: [] };
        if (expenseIds.length > 0) {
            splitsRes = await db.query(`SELECT * FROM expense_splits WHERE expense_id = ANY($1::int[])`, [expenseIds]);
        }

        let expenses = expensesRes.rows.map(exp => {
            return {
                ...exp,
                splits: splitsRes.rows.filter(s => s.expense_id === exp.id)
            };
        });

        // Enforce strict sub-group & personal privacy
        expenses = expenses.filter(exp => {
            if (exp.is_personal) {
                return exp.payer_id === memberId;
            }
            return exp.payer_id === memberId || exp.splits.some(s => s.member_id === memberId);
        });

        res.json(expenses);
    } catch (err) {
        console.error('Error fetching expenses:', err);
        res.status(500).json({ error: 'Server error fetching expenses: ' + err.message });
    }
};

exports.getMyExpenses = async (req, res) => {
    const { ledger_id } = req.params;
    const userId = req.user ? req.user.id : null;

    if (!userId) {
        return res.status(401).json({ error: 'User is not authenticated' });
    }

    try {
        const mRes = await db.query('SELECT id FROM ledger_members WHERE ledger_id = $1 AND user_id = $2', [ledger_id, userId]);
        if (mRes.rows.length === 0) {
            return res.status(404).json({ error: 'User is not a member of this trip ledger' });
        }
        const memberId = mRes.rows[0].id;

        // Query database directly for expenses involving this user
        const query = `
            SELECT DISTINCT e.*
            FROM expenses e
            LEFT JOIN expense_splits es ON e.id = es.expense_id
            WHERE e.ledger_id = $1
              AND (
                  e.payer_id = $2
                  OR (es.member_id = $2 AND (e.is_personal IS NOT TRUE OR e.payer_id = $2))
              )
            ORDER BY e.created_at DESC
        `;
        const expensesRes = await db.query(query, [ledger_id, memberId]);

        const expenseIds = expensesRes.rows.map(e => e.id);
        let splitsRes = { rows: [] };
        if (expenseIds.length > 0) {
            splitsRes = await db.query(`SELECT * FROM expense_splits WHERE expense_id = ANY($1::int[])`, [expenseIds]);
        }

        const expenses = expensesRes.rows.map(exp => ({
            ...exp,
            splits: splitsRes.rows.filter(s => s.expense_id === exp.id)
        }));

        res.json(expenses);
    } catch (err) {
        console.error('Error fetching personal expenses:', err);
        res.status(500).json({ error: 'Server error fetching personal expenses: ' + err.message });
    }
};

exports.getSettlements = async (req, res) => {
    const { ledger_id } = req.params;
    const userId = req.user.id;
    try {
        // Verify ledger membership
        const memberCheck = await db.query(
            'SELECT 1 FROM ledger_members WHERE ledger_id = $1 AND user_id = $2',
            [ledger_id, userId]
        );
        if (memberCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Access denied: You are not involved in this ledger.' });
        }

        const membersRes = await db.query(
            `SELECT lm.id, lm.ledger_id, lm.user_id, 
                    COALESCE(u.display_name, u.username, lm.name) AS name,
                    u.username,
                    u.display_name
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

exports.getMySummary = async (req, res) => {
    const { ledger_id } = req.params;
    const userId = req.user ? req.user.id : null;

    if (!userId) {
        return res.status(401).json({ error: 'User is not authenticated' });
    }

    try {
        // Find member ID for this user in this ledger
        const memberRes = await db.query(
            'SELECT id, name FROM ledger_members WHERE ledger_id = $1 AND user_id = $2',
            [ledger_id, userId]
        );

        if (memberRes.rows.length === 0) {
            return res.status(404).json({ error: 'User is not a member of this trip ledger' });
        }

        const currentMember = memberRes.rows[0];
        const memberId = currentMember.id;

        // Fetch all members, expenses, and splits for debt calculation
        const membersRes = await db.query(
            `SELECT lm.id, lm.ledger_id, lm.user_id, 
                    COALESCE(u.display_name, u.username, lm.name) AS name,
                    u.username,
                    u.display_name
             FROM ledger_members lm 
             LEFT JOIN users u ON lm.user_id = u.id 
             WHERE lm.ledger_id = $1`,
            [ledger_id]
        );
        const expensesRes = await db.query('SELECT * FROM expenses WHERE ledger_id = $1 ORDER BY created_at DESC', [ledger_id]);

        const expenseIds = expensesRes.rows.map(e => e.id);
        let splitsRes = { rows: [] };
        if (expenseIds.length > 0) {
            splitsRes = await db.query(`SELECT * FROM expense_splits WHERE expense_id = ANY($1::int[])`, [expenseIds]);
        }

        // Run debt simplification (automatically excludes is_personal expenses from group settlements)
        const globalSettlement = simplifyDebts(membersRes.rows, expensesRes.rows, splitsRes.rows);

        // Compute personal contributions (what user paid out of pocket)
        const total_contributed = expensesRes.rows
            .filter(e => e.payer_id === memberId)
            .reduce((sum, e) => sum + parseFloat(e.total_amount), 0);

        // Compute personal fair share (what user owed in splits)
        const total_share = splitsRes.rows
            .filter(s => s.member_id === memberId)
            .reduce((sum, s) => sum + parseFloat(s.share_amount), 0);

        const net_balance = parseFloat((total_contributed - total_share).toFixed(2));

        // Filter settlements: ONLY settlements involving current user
        const to_pay = globalSettlement.settlements.filter(s => s.from_id === memberId);
        const to_collect = globalSettlement.settlements.filter(s => s.to_id === memberId);

        // Combined settlements strictly involving this user
        const my_settlements = globalSettlement.settlements.filter(s => s.from_id === memberId || s.to_id === memberId);

        // Filter expenses: ONLY expenses where current user paid or is in splits
        const my_expenses = expensesRes.rows
            .filter(e => {
                if (e.is_personal) {
                    return e.payer_id === memberId;
                }
                return e.payer_id === memberId || splitsRes.rows.some(s => s.expense_id === e.id && s.member_id === memberId);
            })
            .map(exp => ({
                ...exp,
                splits: splitsRes.rows.filter(s => s.expense_id === exp.id)
            }));

        res.json({
            member: currentMember,
            total_contributed: parseFloat(total_contributed.toFixed(2)),
            total_share: parseFloat(total_share.toFixed(2)),
            net_balance,
            to_pay,
            to_collect,
            my_settlements,
            my_expenses
        });
    } catch (err) {
        console.error('Error fetching personal summary:', err);
        res.status(500).json({ error: 'Server error fetching personal summary: ' + err.message });
    }
};
