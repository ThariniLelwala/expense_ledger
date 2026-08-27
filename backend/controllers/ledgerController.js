const db = require('../config/db');

exports.createLedger = async (req, res) => {
    const { title, days, members } = req.body; // members can be an array of { user_id, name } or string names
    const creatorUserId = req.user ? req.user.id : null;

    const client = await db.getClient();
    try {
        await client.query('BEGIN');
        const ledgerRes = await client.query(
            'INSERT INTO ledgers (title, days) VALUES ($1, $2) RETURNING id',
            [title, days || 1]
        );
        const ledgerId = ledgerRes.rows[0].id;

        const memberEntries = [];

        // If creator is logged in, ensure creator is added
        if (creatorUserId) {
            const creatorUser = await client.query('SELECT username, display_name FROM users WHERE id = $1', [creatorUserId]);
            if (creatorUser.rows.length > 0) {
                memberEntries.push({ 
                    user_id: creatorUserId, 
                    name: creatorUser.rows[0].display_name || creatorUser.rows[0].username 
                });
            }
        }

        // Add additional members passed in request
        if (members && Array.isArray(members)) {
            for (const item of members) {
                if (typeof item === 'object' && item.user_id) {
                    if (!memberEntries.some(m => m.user_id === item.user_id)) {
                        memberEntries.push({ user_id: item.user_id, name: item.name || null });
                    }
                } else if (typeof item === 'string' && item.trim()) {
                    const existingUser = await client.query(
                        'SELECT id, username, display_name FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(display_name) = LOWER($1)', 
                        [item.trim()]
                    );
                    if (existingUser.rows.length > 0) {
                        const uid = existingUser.rows[0].id;
                        if (!memberEntries.some(m => m.user_id === uid)) {
                            memberEntries.push({ 
                                user_id: uid, 
                                name: existingUser.rows[0].display_name || existingUser.rows[0].username 
                            });
                        }
                    } else {
                        memberEntries.push({ user_id: null, name: item.trim() });
                    }
                }
            }
        }

        for (const m of memberEntries) {
            await client.query(
                'INSERT INTO ledger_members (ledger_id, user_id, name) VALUES ($1, $2, $3)',
                [ledgerId, m.user_id, m.name]
            );
        }

        await client.query('COMMIT');
        
        // Fetch created members with joined display_name & username
        const membersRes = await client.query(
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

        res.status(201).json({ id: ledgerId, title, days, members: membersRes.rows });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Error creating ledger:', err);
        res.status(500).json({ error: 'Server error while creating ledger: ' + err.message });
    } finally {
        client.release();
    }
};

exports.getLedger = async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;
    try {
        // Verify ledger membership
        const memberCheck = await db.query(
            'SELECT 1 FROM ledger_members WHERE ledger_id = $1 AND user_id = $2',
            [id, userId]
        );
        if (memberCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Access denied: You are not involved in this ledger.' });
        }

        const ledgerRes = await db.query('SELECT * FROM ledgers WHERE id = $1', [id]);
        if (ledgerRes.rows.length === 0) return res.status(404).json({ error: 'Ledger not found' });
        
        const membersRes = await db.query(
            `SELECT lm.id, lm.ledger_id, lm.user_id, 
                    COALESCE(u.display_name, u.username, lm.name) AS name,
                    u.username,
                    u.display_name
             FROM ledger_members lm 
             LEFT JOIN users u ON lm.user_id = u.id 
             WHERE lm.ledger_id = $1 
             ORDER BY lm.id ASC`,
            [id]
        );

        res.json({ ...ledgerRes.rows[0], members: membersRes.rows });
    } catch (err) {
        console.error('Error fetching ledger:', err);
        res.status(500).json({ error: 'Server error fetching ledger: ' + err.message });
    }
};

exports.getAllLedgers = async (req, res) => {
    try {
        const ledgers = await db.query('SELECT * FROM ledgers ORDER BY created_at DESC');
        res.json(ledgers.rows);
    } catch (err) {
        console.error('Error fetching ledgers:', err);
        res.status(500).json({ error: 'Server error fetching ledgers: ' + err.message });
    }
};

exports.getUserLedgers = async (req, res) => {
    const userId = req.user.id;
    try {
        const query = `
            SELECT DISTINCT l.*, 
                   (SELECT COUNT(*) FROM ledger_members lm WHERE lm.ledger_id = l.id) AS member_count,
                   (SELECT COALESCE(SUM(total_amount), 0) FROM expenses e WHERE e.ledger_id = l.id) AS total_expenses
            FROM ledgers l
            JOIN ledger_members lm ON l.id = lm.ledger_id
            WHERE lm.user_id = $1
            ORDER BY l.created_at DESC
        `;
        const ledgers = await db.query(query, [userId]);
        res.json(ledgers.rows);
    } catch (err) {
        console.error('Error fetching user ledgers:', err);
        res.status(500).json({ error: 'Server error fetching user ledgers: ' + err.message });
    }
};

exports.searchLedgerUsers = async (req, res) => {
    const { id } = req.params; // ledger_id
    const { q } = req.query;
    const userId = req.user.id;

    if (!q || !q.trim()) {
        return res.json([]);
    }

    try {
        // Verify ledger membership
        const memberCheck = await db.query(
            'SELECT 1 FROM ledger_members WHERE ledger_id = $1 AND user_id = $2',
            [id, userId]
        );
        if (memberCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Access denied: You are not involved in this ledger.' });
        }

        const usersRes = await db.query(
            `SELECT u.id, u.username, COALESCE(u.display_name, u.username) AS display_name 
             FROM users u
             WHERE (LOWER(u.username) LIKE LOWER($1) OR LOWER(u.display_name) LIKE LOWER($1))
               AND u.id NOT IN (
                   SELECT user_id FROM ledger_members 
                   WHERE ledger_id = $2 AND user_id IS NOT NULL
               )
             ORDER BY display_name ASC, username ASC 
             LIMIT 10`,
            [`%${q.trim()}%`, id]
        );
        res.json(usersRes.rows);
    } catch (err) {
        console.error('Error searching ledger users:', err);
        res.status(500).json({ error: 'Server error searching users: ' + err.message });
    }
};

exports.addMember = async (req, res) => {
    const { id } = req.params; // ledger_id
    const { user_id, name } = req.body;
    const requesterId = req.user.id;

    if (!user_id && (!name || !name.trim())) {
        return res.status(400).json({ error: 'User ID or member name is required' });
    }

    try {
        // Verify ledger membership
        const memberCheck = await db.query(
            'SELECT 1 FROM ledger_members WHERE ledger_id = $1 AND user_id = $2',
            [id, requesterId]
        );
        if (memberCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Access denied: You are not involved in this ledger.' });
        }

        let finalUserId = user_id || null;
        let finalName = name ? name.trim() : null;

        if (finalUserId) {
            // Check if user already in ledger
            const existing = await db.query(
                'SELECT * FROM ledger_members WHERE ledger_id = $1 AND user_id = $2',
                [id, finalUserId]
            );
            if (existing.rows.length > 0) {
                return res.status(400).json({ error: 'User is already a member of this ledger' });
            }
            const uRes = await db.query('SELECT username, display_name FROM users WHERE id = $1', [finalUserId]);
            if (uRes.rows.length > 0) {
                finalName = uRes.rows[0].display_name || uRes.rows[0].username;
            }
        } else if (finalName) {
            // Check if user name matches a registered user by username or display_name
            const uRes = await db.query(
                'SELECT id, username, display_name FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(display_name) = LOWER($1)', 
                [finalName]
            );
            if (uRes.rows.length > 0) {
                finalUserId = uRes.rows[0].id;
                finalName = uRes.rows[0].display_name || uRes.rows[0].username;

                const existing = await db.query(
                    'SELECT * FROM ledger_members WHERE ledger_id = $1 AND user_id = $2',
                    [id, finalUserId]
                );
                if (existing.rows.length > 0) {
                    return res.status(400).json({ error: 'User is already a member of this ledger' });
                }
            }
        }

        const insertRes = await db.query(
            'INSERT INTO ledger_members (ledger_id, user_id, name) VALUES ($1, $2, $3) RETURNING *',
            [id, finalUserId, finalName]
        );

        const newMember = insertRes.rows[0];
        res.status(201).json({
            id: newMember.id,
            ledger_id: newMember.ledger_id,
            user_id: newMember.user_id,
            name: finalName
        });
    } catch (err) {
        console.error('Error adding member:', err);
        res.status(500).json({ error: 'Server error adding member: ' + err.message });
    }
};
