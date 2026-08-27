const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret_expense_ledger_key_2026';

exports.register = async (req, res) => {
    const { username, password, display_name } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }

    if (username.trim().length < 3) {
        return res.status(400).json({ error: 'Username must be at least 3 characters long' });
    }

    if (password.length < 4) {
        return res.status(400).json({ error: 'Password must be at least 4 characters long' });
    }

    try {
        const existingUser = await db.query('SELECT * FROM users WHERE LOWER(username) = LOWER($1)', [username.trim()]);
        if (existingUser.rows.length > 0) {
            return res.status(400).json({ error: 'Username is already taken' });
        }

        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(password, salt);
        const finalDisplayName = (display_name && display_name.trim()) ? display_name.trim() : username.trim();

        const newUser = await db.query(
            'INSERT INTO users (username, password_hash, display_name) VALUES ($1, $2, $3) RETURNING id, username, display_name, created_at',
            [username.trim(), password_hash, finalDisplayName]
        );

        const user = newUser.rows[0];
        const token = jwt.sign(
            { id: user.id, username: user.username, display_name: user.display_name },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            token,
            user: {
                id: user.id,
                username: user.username,
                display_name: user.display_name,
                created_at: user.created_at
            }
        });
    } catch (err) {
        console.error('Error during registration:', err);
        res.status(500).json({ error: 'Server error during registration: ' + err.message });
    }
};

exports.login = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }

    try {
        const userRes = await db.query('SELECT * FROM users WHERE LOWER(username) = LOWER($1)', [username.trim()]);
        if (userRes.rows.length === 0) {
            return res.status(400).json({ error: 'Invalid username or password' });
        }

        const user = userRes.rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid username or password' });
        }

        const token = jwt.sign(
            { id: user.id, username: user.username, display_name: user.display_name || user.username },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                display_name: user.display_name || user.username,
                created_at: user.created_at
            }
        });
    } catch (err) {
        console.error('Error during login:', err);
        res.status(500).json({ error: 'Server error during login: ' + err.message });
    }
};

exports.getMe = async (req, res) => {
    try {
        const userRes = await db.query('SELECT id, username, display_name, created_at FROM users WHERE id = $1', [req.user.id]);
        if (userRes.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        const user = userRes.rows[0];
        res.json({
            id: user.id,
            username: user.username,
            display_name: user.display_name || user.username,
            created_at: user.created_at
        });
    } catch (err) {
        console.error('Error in getMe:', err);
        res.status(500).json({ error: 'Server error fetching user profile' });
    }
};
