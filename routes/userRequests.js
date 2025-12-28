const bcrypt = require("bcryptjs");
const Joi = require("joi");
const express = require("express");
const { db, databaseConfigs } = require("../db");
const { v4: uuidv4 } = require("uuid");
const router = express.Router();
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const moderatorAdmin = require("../middleware/moderatorAdmin");
const { sendEmail } = require("./email");
const mysql = require("mysql2/promise");

// Get all user requests
router.get("/", [auth, moderatorAdmin], async (req, res) => {
    const page = parseInt(req.query.page) || 0; // Default to page 0
    const limit = parseInt(req.query.limit) || 10; // Default to limit 10
    
    // Calculate the offset
    const offset = page * limit;

    // Query to get paginated data and total count
    let countQuery = 'SELECT COUNT(*) AS totalUserRequests FROM userrequests';
    let sqlGetUserRequests = "SELECT * FROM userrequests";

    let queryParams = [];
    let queryConditions = [];
    let email = req.query.email.toLowerCase();
    let name = req.query.name.toLowerCase();

    if (email && email !== "") {
        queryConditions.push("LOWER(email) = ?");
        queryParams.push(email.trim());
    }

    if (name && name !== "") {
        queryConditions.push("LOWER(name) like ?");
        queryParams.push("%" + name.trim() + "%");
    }

    if (queryParams.length !== 0) {
        countQuery += " where ";
        sqlGetUserRequests += " where ";
        countQuery += queryConditions.join(" and ");
        sqlGetUserRequests += queryConditions.join(" and ");
    }

    const [result] = await db.query(countQuery, queryParams);

    sqlGetUserRequests += " LIMIT ? OFFSET ?";
    queryParams.push(limit);
    queryParams.push(offset);

    const totalUserRequests = result[0].totalUserRequests;
    const totalPages = Math.ceil(totalUserRequests / limit);
    const [userRequests] = await db.query(sqlGetUserRequests, queryParams);
    
    res.json({
        data: userRequests,
        pagination: {
            totalUserRequests,
            totalPages,
            page,
            limit
        }
    });
});

//user sign up and wait for the permetion of the admin
router.post("/", async (req, res) => {
    const { error } = validateUserRequest(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    const name = req.body.name;
    const phone = req.body.phone;

    const lowerCaseEmail = req.body.email.toLowerCase();
    let sql = `SELECT * FROM userrequests WHERE lower(email) = ? OR name = ? OR phone = ?`;
    const [rows] = await db.query(sql, [lowerCaseEmail, name, phone]);

    if (rows.length > 0)
        return res.status(400).send("!!!المستخدم مسجل بالفعل");

    let sql2 = `SELECT * FROM teachers WHERE lower(email) = ? OR name = ? OR phone = ?`;
    const [rows2] = await db.query(sql2, [lowerCaseEmail, name, phone]);

    if (rows2.length > 0)
        return res.status(400).send("!!!المستخدم مسجل بالفعل");

    let sql3 = `SELECT * FROM users WHERE lower(email) = ? OR name = ? OR phone = ?`;
    const [rows3] = await db.query(sql3, [lowerCaseEmail, name, phone]);

    if (rows3.length > 0)
        return res.status(400).send("!!!المستخدم مسجل بالفعل");

    const salt = await bcrypt.genSalt(10);
    req.body.password = await bcrypt.hash(req.body.password, salt);

    let sql4 = `INSERT INTO userrequests (name, email, password, isModerator, majorId, phone) VALUES (?, ?, ?, ?, ?, ?)`;
    await db.query(sql4, [
        req.body.name,
        req.body.email,
        req.body.password,
        req.body.isModerator,
        req.body.majorId,
        req.body.phone,
    ]);

    res.status(200).send("ok");
});

//admin Delete a request
router.delete("/:id", [auth, admin], async (req, res) => {
    let sql = `DELETE FROM userrequests WHERE id = ?`;
    await db.query(sql, [req.params.id]);
    res.status(200).send({ id: req.params.id });
});

//admin accept request
router.put("/:id", [auth, moderatorAdmin], async (req, res) => {
    let sql = `SELECT * FROM userrequests WHERE id = ?`;
    const [row] = await db.query(sql, [req.params.id]);
    let userRequest = row[0];

    const id = uuidv4();

    const connection = await mysql.createConnection(databaseConfigs);

    if (userRequest && userRequest.isModerator) {
        let sql1 = `DELETE FROM userrequests WHERE id = ?`;
        let sql2 = `INSERT INTO teachers (course_id, name, email, password, isModerator, loginId, phone) VALUES (?, ?, ?, ?, ?, ?, ?)`;
        try {
            await connection.beginTransaction();
            await connection.query(sql1, [req.params.id]);
            await connection.query(sql2, [
                userRequest.majorId,
                userRequest.name,
                userRequest.email,
                userRequest.password,
                userRequest.isModerator,
                id,
                userRequest.phone,
            ]);
            await connection.commit();
            await connection.end();
        } catch (err) {
            await connection.rollback();
            await connection.end();
            return res
                .status(500)
                .send("Something goes wrong!, try again later");
        }
    } else {
        let sql1 = `DELETE FROM userrequests WHERE id = ?`;
        let sql2 = `INSERT INTO users (name, email, password, isModerator, loginId, phone) VALUES (?, ?, ?, ?, ?, ?)`;
        try {
            await connection.beginTransaction();
            await connection.query(sql1, [req.params.id]);
            await connection.query(sql2, [
                userRequest.name,
                userRequest.email,
                userRequest.password,
                userRequest.isModerator,
                id,
                userRequest.phone,
            ]);
            await connection.commit();
            await connection.end();
        } catch (err) {
            await connection.rollback();
            await connection.end();
            return res
                .status(500)
                .send("Something goes wrong!, try again later");
        }
    }

    emailBody =
        `${userRequest.email} :المستخدم` +
        "\n" +
        `لقد تم قبول طلب انضمامك الى المبدع للتعليم الإلكتروني بنجاح، نتمنى لك رحلة تعليمية موفقة`;

    try {
        await sendEmail(emailBody, userRequest.email);
    } catch (error) {
        console.error(error);
    }

    return res.status(200).send("ok");
});

//user (admin, simple user, moderator) notifications
router.get("/:id/notifications", auth, async (req, res) => {
    const { isModerator } = req.user;
    let sqlGetNotifications = "";
    if (isModerator) {
        sqlGetNotifications =
            "SELECT * FROM usernotifications WHERE teacher_id = ? ORDER BY date DESC";
    } else {
        sqlGetNotifications =
            "SELECT * FROM usernotifications WHERE user_id = ? ORDER BY date DESC";
    }

    const [userNotifications] = await db.query(sqlGetNotifications, [
        req.params.id,
    ]);

    res.status(200).send(userNotifications);
});

// make a notfication open
router.patch("/notifications/:id", auth, async (req, res) => {
    const sqlUpdateNotify =
        "UPDATE usernotifications SET open = ? WHERE id = ?";
    await db.query(sqlUpdateNotify, [1, req.params.id]);

    res.status(200).send({ id: req.params.id });
});

function validateUserRequest(user) {
    const schema = Joi.object({
        name: Joi.string().min(5).max(50).required(),

        email: Joi.string()
            .min(5)
            .max(255)
            .email()
            .pattern(/@gmail\.com$/)
            .required(),

        password: Joi.string().min(5).max(255).required(),

        isModerator: Joi.boolean().required(),

        majorId: Joi.number().integer().allow(null),

        phone: Joi.string()
            .pattern(/^[0-9]+$/)
            .min(10)
            .max(15)
            .required(),
    });

    return schema.validate(user, {
        abortEarly: true,
        stripUnknown: true,
    });
}

module.exports = router;
