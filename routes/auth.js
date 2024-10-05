require("dotenv").config();
const Joi = require("joi");
const bcrypt = require("bcryptjs");
const _ = require("lodash");
const express = require("express");
const router = express.Router();
const { db } = require("../db");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const { sendEmail } = require("./email");
const auth = require("../middleware/auth");

router.post("/", async (req, res) => {
    const { error } = validate(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    let emailBody = "";
    if (req.body.isModerator) {
        let sql = `SELECT * FROM teachers WHERE lower(email) = ?`;
        const [rows] = await db.query(sql, [req.body.email.toLowerCase()]);

        if (!rows.length)
            return res
                .status(400)
                .send("البريد الإلكتروني او كلمة السر او التخصص غير صحيح");

        let teacher = rows[0];

        const validPassword = await bcrypt.compare(
            req.body.password,
            teacher.password
        );
        if (!validPassword)
            return res
                .status(400)
                .send("البريد الإلكتروني او كلمة السر او التخصص غير صحيح");

        if (teacher.course_id !== req.body.majorId)
            return res
                .status(400)
                .send("البريد الإلكتروني او كلمة السر او التخصص غير صحيح");

        if (teacher.isBlocked) {
            return res
                .status(400)
                .send("تعذر الدخول، لقد تم حظرك من قبل المسؤول");
        }

        const verificationCode = uuidv4();
        let updateVerficationCode = `UPDATE teachers SET verificationCode = ? WHERE id = ?`;
        await db.query(updateVerficationCode, [verificationCode, teacher.id]);
        emailBody =
            `${req.body.email} :المستخدم` +
            "\n" +
            `${verificationCode} :رمز التحقق`;
    } else {
        let sql = `SELECT * FROM users WHERE lower(email) = ?`;
        const [rows] = await db.query(sql, [req.body.email.toLowerCase()]);

        if (!rows.length)
            return res.status(400).send("البريد الإلكتروني او كلمة السر غير صحيحة");

        let user = rows[0];

        const validPassword = await bcrypt.compare(
            req.body.password,
            user.password
        );
        if (!validPassword) {
            return res.status(400).send("البريد الإلكتروني او كلمة السر غير صحيحة");
        }

        if (user.isBlocked) {
            return res
                .status(400)
                .send("تعذر الدخول، لقد تم حظرك من قبل المسؤول");
        }

        if (user.isAdmin) {
            const id = uuidv4();
            user.loginId = id;

            let sql2 = `UPDATE users SET loginId = ? WHERE id = ?`;
            await db.query(sql2, [id, user.id]);

            let sqlUpdateDeviceInfo = `INSERT INTO user_device_info (user_id, device_info) VALUES (?, ?)`;
            await db.query(sqlUpdateDeviceInfo, [user.id, JSON.stringify(req.body.deviceInfo)]);

            const token = userGenerateAuthToken(user);
            return res.send({
                jwt: token,
            });
        }

        const fingerprint = req.body.fingerprint;
        const maxFingerprintCount = user.max_fingerprint_count;
        let fingerprintCount = user.fingerprint_count;
        let fingerprints = user.fingerprint === null ? "" : user.fingerprint;

        if (!fingerprints.includes(fingerprint)) {
            if (fingerprintCount + 1 > maxFingerprintCount) {
                return res
                    .status(400)
                    .send(
                        "تعذر الدخول، لقد تجاوزت العدد المسموح به للاجهزة المرتبطة"
                    );
            }
        }

        const verificationCode = uuidv4();
        let updateVerficationCode = `UPDATE users SET verificationCode = ? WHERE id = ?`;
        await db.query(updateVerficationCode, [verificationCode, user.id]);
        emailBody =
            `${req.body.email} :المستخدم` +
            "\n" +
            `${verificationCode} :رمز التحقق`;
    }

    try {
        await sendEmail(emailBody, req.body.email);
    } catch (error) {
        console.error(error);
    }

    return res.status(200).send("تم تحديد هوية المستخدم بنجاح");
});

router.post("/verification", async (req, res) => {
    const { error } = validateVerification(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    if (req.body.isModerator) {
        let sql = `SELECT * FROM teachers WHERE lower(email) = ?`;
        const [rows] = await db.query(sql, [req.body.email.toLowerCase()]);

        if (!rows.length)
            return res
                .status(400)
                .send("البريد الإلكتروني او كلمة السر او التخصص غير صحيح");

        let teacher = rows[0];

        const validPassword = await bcrypt.compare(
            req.body.password,
            teacher.password
        );
        if (!validPassword)
            return res
                .status(400)
                .send("البريد الإلكتروني او كلمة السر او التخصص غير صحيح");

        if (teacher.course_id !== req.body.majorId)
            return res
                .status(400)
                .send("البريد الإلكتروني او كلمة السر او التخصص غير صحيح");

        if (teacher.verificationCode !== req.body.code) {
            return res.status(400).send("رقم التحقق غير صحيح");
        }

        const id = uuidv4();
        teacher.loginId = id;

        let sql2 = `UPDATE teachers SET loginId = ? WHERE id = ?`;
        await db.query(sql2, [id, teacher.id]);

        const token = teacherGenerateAuthToken(teacher);
        return res.send({
            jwt: token,
        });
    } else {
        let sql = `SELECT * FROM users WHERE lower(email) = ?`;
        const [rows] = await db.query(sql, [req.body.email.toLowerCase()]);

        if (!rows.length)
            return res.status(400).send("البريد الإلكتروني او كلمة السر غير صحيحة");

        let user = rows[0];

        const validPassword = await bcrypt.compare(
            req.body.password,
            user.password
        );
        if (!validPassword) {
            return res.status(400).send("البريد الإلكتروني او كلمة السر غير صحيحة");
        }

        if (user.verificationCode !== req.body.code) {
            return res.status(400).send("رقم التحقق غير صحيح");
        }

        const fingerprint = req.body.fingerprint;
        const maxFingerprintCount = user.max_fingerprint_count;
        let fingerprintCount = user.fingerprint_count;
        let fingerprints = user.fingerprint === null ? "" : user.fingerprint;
        if (!user.isAdmin && !fingerprints.includes(fingerprint)) {
            if (fingerprintCount + 1 > maxFingerprintCount) {
                return res
                    .status(400)
                    .send(
                        "تعذر الدخول، لقد تجاوزت العدد المسموح به للاجهزة المرتبطة"
                    );
            } else {
                fingerprintCount++;
                fingerprints = fingerprints + fingerprint + ",";
                let sqlUpdateDeviceInfo = `INSERT INTO user_device_info (user_id, device_info) VALUES (?, ?)`;
                await db.query(sqlUpdateDeviceInfo, [user.id, JSON.stringify(req.body.deviceInfo)]);
            }
        }

        const id = uuidv4();
        user.loginId = id;

        let sql2 = `UPDATE users SET loginId = ?, fingerprint = ?, fingerprint_count = ?, login_count = ? WHERE id = ?`;
        await db.query(sql2, [
            id,
            fingerprints,
            fingerprintCount,
            ++user.login_count,
            user.id,
        ]);

        const token = userGenerateAuthToken(user);
        return res.send({
            jwt: token,
        });
    }
});

router.post("/me", [auth], (req, res) => {
    return res.status(200).send("ok");
});

function validate(req) {
    const schema = {
        email: Joi.string().min(5).max(255).required().email().regex(/@gmail\.com$/),
        password: Joi.string().min(5).max(255).required(),
        isModerator: Joi.boolean().required(),
        majorId: Joi.number().integer().allow(null),
        fingerprint: Joi.number().integer().required(),
        deviceInfo: Joi.object().required()
    };

    return Joi.validate(req, schema);
}

function validateVerification(req) {
    const schema = {
        email: Joi.string().min(5).max(255).required().email().regex(/@gmail\.com$/),
        password: Joi.string().min(5).max(255).required(),
        isModerator: Joi.boolean().required(),
        majorId: Joi.number().integer().allow(null),
        code: Joi.string().min(10).max(255).required(),
        fingerprint: Joi.number().integer().required(),
        deviceInfo: Joi.object().required()
    };

    return Joi.validate(req, schema);
}

function teacherGenerateAuthToken(teacher) {
    const token = jwt.sign(
        {
            id: teacher.id,
            name: teacher.name,
            email: teacher.email,
            isModerator: teacher.isModerator,
            majorId: teacher.course_id,
            loginId: teacher.loginId,
        },
        "mySecretKey"
    );
    return token;
}

function userGenerateAuthToken(user) {
    const token = jwt.sign(
        {
            id: user.id,
            name: user.name,
            email: user.email,
            isAdmin: user.isAdmin,
            isModerator: user.isModerator,
            loginId: user.loginId,
        },
        "mySecretKey"
    );
    return token;
}
module.exports = router;
