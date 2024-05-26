const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const {db} = require('../db');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/', [auth, admin], async (req, res) => {
    let email = req.query.email.toLowerCase();
    let sqlGetUsers = `SELECT id, name, email, phone, isModerator, fingerprint_count, login_count, max_fingerprint_count, isBlocked FROM users WHERE isAdmin IS NULL`;
    sqlGetUsers = email && email !== '' ? sqlGetUsers + ' and lower(email) = ?' : sqlGetUsers;

    const [users] = await db.query(sqlGetUsers, [email]);
    res.status(200).send(users);
});

router.put('/:id', [auth, admin], async (req, res) => {
    let { name, email, password, clearFingerprint } = req.body;
    if (name) {
        let sqlUpdateStudentName = 'UPDATE users SET name = ? WHERE id = ?';
        await db.query(sqlUpdateStudentName, [name, req.params.id]);
    }

    if (email) {
        let sqlUpdateStudentName = 'UPDATE users SET email = ? WHERE id = ?';
        await db.query(sqlUpdateStudentName, [email, req.params.id]);
    }

    if (password) {
        let sqlUpdateStudentName = 'UPDATE users SET password = ? WHERE id = ?';
        const salt = await bcrypt.genSalt(10);
        password = await bcrypt.hash(password, salt);
        await db.query(sqlUpdateStudentName, [password, req.params.id]);
    }

    if (clearFingerprint) {
        let sqlUpdateStudentFingerprint = 'UPDATE users SET fingerprint = ?, fingerprint_count = ? WHERE id = ?';
        await db.query(sqlUpdateStudentFingerprint, ['', 0, req.params.id]);
    }

    let sqlGetUpdatedStudent =
        'SELECT id, name, email, phone, isModerator, fingerprint_count, login_count, max_fingerprint_count, isBlocked FROM users WHERE id = ?';
    const [student] = await db.query(sqlGetUpdatedStudent, [req.params.id]);

    res.status(200).send({
        id: req.params.id,
        newStudent: student[0],
    });
});

router.put('/block/:id', [auth, admin], async (req, res) => {
    const {isBlock} = req.body;
    const {id: userId} = req.params;
    let sqlUpdateUserBlockStatus = 'update users set isBlocked = ? where id = ?';
    await db.query(sqlUpdateUserBlockStatus, [isBlock, userId]);
    
    let sqlGetUpdatedStudent =
        'SELECT id, name, email, phone, isModerator, fingerprint_count, login_count, max_fingerprint_count, isBlocked FROM users WHERE id = ?';
    const [student] = await db.query(sqlGetUpdatedStudent, [userId]);

    return res.status(200).send({
        id: req.params.id,
        newStudent: student[0],
    });
});

router.delete('/:id', [auth, admin], async (req, res) => {
    let sqlDeleteUser = 'DELETE FROM users WHERE id = ? ';
    await db.query(sqlDeleteUser, [req.params.id]);
    return res.status(200).send({ id: req.params.id });
});

module.exports = router;
