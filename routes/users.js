const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const { db } = require("../db");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

router.get("/", [auth, admin], async (req, res) => {
    const page = parseInt(req.query.page) || 0; // Default to page 0
    const limit = parseInt(req.query.limit) || 10; // Default to limit 10
    
    // Calculate the offset
    const offset = page * limit;

    // Query to get paginated data and total count
    let countQuery = 'SELECT COUNT(*) AS totalUsers FROM users';    
    let sqlGetUsers = `SELECT id, name, email, phone, isModerator, fingerprint_count, login_count, max_fingerprint_count, isBlocked FROM users`;
    
    let queryParams = [];
    let queryConditions = [];
    let email = req.query.email.toLowerCase();
    let name = req.query.name.toLowerCase();

    queryConditions.push("isAdmin IS NULL")
    if (email && email !== "") {
        queryConditions.push("LOWER(email) = ?");
        queryParams.push(email.trim());
    }

    if (name && name !== "") {
        queryConditions.push("LOWER(name) like ?");
        queryParams.push("%" + name.trim() + "%");
    }

    if (queryConditions.length !== 0) {
        countQuery += " where ";
        sqlGetUsers += " where ";
        countQuery += queryConditions.join(" and ");
        sqlGetUsers += queryConditions.join(" and ");
    }
    
    const [result] = await db.query(countQuery, queryParams);

    sqlGetUsers += " LIMIT ? OFFSET ?";
    queryParams.push(limit);
    queryParams.push(offset);

    const totalUsers = result[0].totalUsers;
    const totalPages = Math.ceil(totalUsers / limit);
    const [users] = await db.query(sqlGetUsers, queryParams);

    res.json({
        data: users,
        pagination: {
            totalUsers,
            totalPages,
            page,
            limit
        }
    });
});

router.put("/:id", [auth, admin], async (req, res) => {
    let { name, email, password, clearFingerprint } = req.body;
    if (name) {
        let sqlUpdateStudentName = "UPDATE users SET name = ? WHERE id = ?";
        await db.query(sqlUpdateStudentName, [name, req.params.id]);
    }

    if (email) {
        let sqlUpdateStudentName = "UPDATE users SET email = ? WHERE id = ?";
        await db.query(sqlUpdateStudentName, [email, req.params.id]);
    }

    if (password) {
        let sqlUpdateStudentName = "UPDATE users SET password = ? WHERE id = ?";
        const salt = await bcrypt.genSalt(10);
        password = await bcrypt.hash(password, salt);
        await db.query(sqlUpdateStudentName, [password, req.params.id]);
    }

    if (clearFingerprint) {
        let sqlClearStudentFingerprint =
            "UPDATE users SET fingerprint = ?, fingerprint_count = ? WHERE id = ?";
        await db.query(sqlClearStudentFingerprint, ["", 0, req.params.id]);

        let sqlClearDeviceInfo = "DELETE FROM user_device_info WHERE user_id = ?";
        await db.query(sqlClearDeviceInfo, [req.params.id]);
    }

    let sqlGetUpdatedStudent =
        "SELECT id, name, email, phone, isModerator, fingerprint_count, login_count, max_fingerprint_count, isBlocked FROM users WHERE id = ?";
    const [student] = await db.query(sqlGetUpdatedStudent, [req.params.id]);

    res.status(200).send({
        id: req.params.id,
        newStudent: student[0],
    });
});

router.put("/block/:id", [auth, admin], async (req, res) => {
    const { isBlock } = req.body;
    const { id: userId } = req.params;
    let sqlUpdateUserBlockStatus =
        "update users set isBlocked = ? where id = ?";
    await db.query(sqlUpdateUserBlockStatus, [isBlock, userId]);

    let sqlGetUpdatedStudent =
        "SELECT id, name, email, phone, isModerator, fingerprint_count, login_count, max_fingerprint_count, isBlocked FROM users WHERE id = ?";
    const [student] = await db.query(sqlGetUpdatedStudent, [userId]);

    return res.status(200).send({
        id: req.params.id,
        newStudent: student[0],
    });
});

router.delete("/:id", [auth, admin], async (req, res) => {
    let sqlDeleteUser = "DELETE FROM users WHERE id = ? ";
    await db.query(sqlDeleteUser, [req.params.id]);
    return res.status(200).send({ id: req.params.id });
});

router.get("/:id/payment-actions", [auth, admin], async (req, res) => {
    const { id: userId } = req.params;
 
    let sqlGetPaymentActions =
        "SELECT uc.chapter_id as chapterId, uc.user_id as userId, uc.payment as payment, c.name as chapter, cc.name as classcourse, t.name as teacher, co.name as course FROM user_chapter uc inner join chapters c on c.id = uc.chapter_id and uc.user_id = ? " +
        "inner join classcourses cc on cc.id = c.classcourse_id " +
        "inner join teachers t on t.id = cc.teacher_id " +
        "inner join courses co on co.id = cc.course_id";
    const [paymentActions] = await db.query(sqlGetPaymentActions, [userId]);
    
    return res.status(200).send(paymentActions);
});

router.get("/:id/device-info", [auth, admin], async (req, res) => {
    const { id: userId } = req.params;
 
    let sqlGetDeviceInfo = "SELECT * from user_device_info where user_id = ?";
    const [deviceInfo] = await db.query(sqlGetDeviceInfo, [userId]);
    
    return res.status(200).send(deviceInfo);
});

router.put("/:userId/chapters/:chapterId/payment-actions", [auth, admin], async (req, res) => {
    const { userId, chapterId } = req.params;
    const { newPaymentAmount } = req.body;

    const updatePaymentAmountSql = "update user_chapter set payment = ? where user_id = ? and chapter_id = ?";
    await db.query(updatePaymentAmountSql, [newPaymentAmount, userId, chapterId]);
    return res.status(200).send({ chapterId, userId, newPaymentAmount });
});

module.exports = router;
