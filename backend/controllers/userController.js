const db = require('../config/db');

exports.searchUsers = async (req, res) => {
    const { q } = req.query;

    if (!q || !q.trim()) {
        return res.json([]);
    }

    try {
        const usersRes = await db.query(
            'SELECT id, username FROM users WHERE LOWER(username) LIKE LOWER($1) ORDER BY username ASC LIMIT 10',
            [`%${q.trim()}%`]
        );
        res.json(usersRes.rows);
    } catch (err) {
        console.error('Error searching users:', err);
        res.status(500).json({ error: 'Server error searching users: ' + err.message });
    }
};
