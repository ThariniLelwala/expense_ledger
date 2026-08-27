const db = require('../config/db');
const { simplifyDebts } = require('../utils/splitter');

exports.getGuestLedger = async (req, res) => {
    const { token } = req.params;

    if (!token || typeof token !== 'string' || token.trim().length < 8) {
        return res.status(400).json({ error: 'Invalid invite token format' });
    }

    try {
        // Validate guest invite token
        const memberRes = await db.query(
            `SELECT lm.id, lm.ledger_id, lm.user_id, lm.name, lm.invite_token,
                    l.id AS ledger_id, l.title AS ledger_title, l.days AS ledger_days, l.created_at AS ledger_created_at
             FROM ledger_members lm
             JOIN ledgers l ON lm.ledger_id = l.id
             WHERE lm.invite_token = $1`,
            [token.trim()]
        );

        if (memberRes.rows.length === 0) {
            return res.status(404).json({ error: 'Invalid or expired guest invite token.' });
        }

        const currentMember = memberRes.rows[0];
        const ledgerId = currentMember.ledger_id;
        const memberId = currentMember.id;

        // Fetch all trip members
        const membersRes = await db.query(
            `SELECT lm.id, lm.ledger_id, lm.user_id, 
                    COALESCE(u.display_name, u.username, lm.name) AS name,
                    u.username,
                    u.display_name
             FROM ledger_members lm 
             LEFT JOIN users u ON lm.user_id = u.id 
             WHERE lm.ledger_id = $1 
             ORDER BY lm.id ASC`,
            [ledgerId]
        );

        // Fetch all expenses
        const expensesRes = await db.query(
            'SELECT * FROM expenses WHERE ledger_id = $1 ORDER BY created_at DESC',
            [ledgerId]
        );

        const expenseIds = expensesRes.rows.map(e => e.id);
        let splitsRes = { rows: [] };
        if (expenseIds.length > 0) {
            splitsRes = await db.query(
                `SELECT * FROM expense_splits WHERE expense_id = ANY($1::int[])`,
                [expenseIds]
            );
        }

        // Run debt calculation
        const globalSettlement = simplifyDebts(membersRes.rows, expensesRes.rows, splitsRes.rows);

        // Compute personal contributions and share for this guest
        const total_contributed = expensesRes.rows
            .filter(e => e.payer_id === memberId)
            .reduce((sum, e) => sum + parseFloat(e.total_amount), 0);

        const total_share = splitsRes.rows
            .filter(s => s.member_id === memberId)
            .reduce((sum, s) => sum + parseFloat(s.share_amount), 0);

        const net_balance = parseFloat((total_contributed - total_share).toFixed(2));

        const to_pay = globalSettlement.settlements.filter(s => s.from_id === memberId);
        const to_collect = globalSettlement.settlements.filter(s => s.to_id === memberId);
        const my_settlements = globalSettlement.settlements.filter(s => s.from_id === memberId || s.to_id === memberId);

        // Visible expenses for guest (excluding other members' personal expenses)
        const visibleExpenses = expensesRes.rows
            .map(exp => ({
                ...exp,
                splits: splitsRes.rows.filter(s => s.expense_id === exp.id)
            }))
            .filter(exp => {
                if (exp.is_personal) {
                    return exp.payer_id === memberId;
                }
                return true;
            });

        res.json({
            ledger: {
                id: ledgerId,
                title: currentMember.ledger_title,
                days: currentMember.ledger_days,
                created_at: currentMember.ledger_created_at
            },
            guest: {
                id: currentMember.id,
                name: currentMember.name,
                invite_token: currentMember.invite_token
            },
            members: membersRes.rows,
            my_summary: {
                total_contributed: parseFloat(total_contributed.toFixed(2)),
                total_share: parseFloat(total_share.toFixed(2)),
                net_balance,
                to_pay,
                to_collect,
                my_settlements
            },
            expenses: visibleExpenses,
            settlements: globalSettlement
        });
    } catch (err) {
        console.error('Error fetching guest ledger:', err);
        res.status(500).json({ error: 'Server error loading guest workspace: ' + err.message });
    }
};

exports.createGuestExpense = async (req, res) => {
    const { token } = req.params;
    const { title, total_amount, payer_id, split_among, is_personal } = req.body;

    if (!token || typeof token !== 'string' || token.trim().length < 8) {
        return res.status(400).json({ error: 'Invalid invite token format' });
    }

    try {
        // Validate guest invite token
        const memberRes = await db.query(
            'SELECT id, ledger_id, name FROM ledger_members WHERE invite_token = $1',
            [token.trim()]
        );

        if (memberRes.rows.length === 0) {
            return res.status(404).json({ error: 'Invalid or expired guest invite token.' });
        }

        const currentGuest = memberRes.rows[0];
        const ledgerId = currentGuest.ledger_id;

        // Strict input validation
        if (!title || typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({ error: 'Expense title is required' });
        }
        if (title.trim().length > 255) {
            return res.status(400).json({ error: 'Expense title cannot exceed 255 characters' });
        }

        const parsedAmount = parseFloat(total_amount);
        if (isNaN(parsedAmount) || parsedAmount <= 0) {
            return res.status(400).json({ error: 'Total amount must be a positive number greater than 0' });
        }
        if (parsedAmount > 10000000) {
            return res.status(400).json({ error: 'Total amount exceeds allowed maximum limit' });
        }

        // Fetch all valid members in this ledger for boundary check
        const validMembersRes = await db.query(
            'SELECT id FROM ledger_members WHERE ledger_id = $1',
            [ledgerId]
        );
        const validMemberIds = validMembersRes.rows.map(m => m.id);

        const chosenPayerId = payer_id ? parseInt(payer_id) : currentGuest.id;
        if (!validMemberIds.includes(chosenPayerId)) {
            return res.status(400).json({ error: 'Selected payer is not a valid member of this trip ledger' });
        }

        const isPersonalExpense = Boolean(is_personal);
        const rawSplitAmong = split_among || req.body.splitAmong;
        let finalSplitAmong = [];

        if (isPersonalExpense) {
            finalSplitAmong = [chosenPayerId];
        } else {
            if (!rawSplitAmong || !Array.isArray(rawSplitAmong) || rawSplitAmong.length === 0) {
                return res.status(400).json({ error: 'You must select at least one member to split with' });
            }
            finalSplitAmong = rawSplitAmong.map(id => parseInt(id));
            
            // Boundary enforcement: ensure all split targets strictly belong to this trip
            const invalidMembers = finalSplitAmong.filter(id => !validMemberIds.includes(id));
            if (invalidMembers.length > 0) {
                return res.status(400).json({ error: 'One or more split participants do not belong to this trip' });
            }
        }

        const client = await db.getClient();
        try {
            await client.query('BEGIN');

            const expenseRes = await client.query(
                'INSERT INTO expenses (ledger_id, title, total_amount, payer_id, is_personal) VALUES ($1, $2, $3, $4, $5) RETURNING *',
                [ledgerId, title.trim(), parsedAmount.toFixed(2), chosenPayerId, isPersonalExpense]
            );
            const expense = expenseRes.rows[0];

            const share_amount = (parsedAmount / finalSplitAmong.length).toFixed(2);
            for (const mid of finalSplitAmong) {
                await client.query(
                    'INSERT INTO expense_splits (expense_id, member_id, share_amount) VALUES ($1, $2, $3)',
                    [expense.id, mid, share_amount]
                );
            }

            await client.query('COMMIT');
            res.status(201).json(expense);
        } catch (err) {
            await client.query('ROLLBACK');
            console.error('Error creating guest expense in transaction:', err);
            res.status(500).json({ error: 'Server error recording guest expense: ' + err.message });
        } finally {
            client.release();
        }
    } catch (err) {
        console.error('Error validating guest expense:', err);
        res.status(500).json({ error: 'Server error processing guest expense: ' + err.message });
    }
};
