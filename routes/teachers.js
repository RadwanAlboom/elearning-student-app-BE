const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const { db } = require("../db");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

router.get("/", [auth, admin], async (req, res) => {
    let email = req.query.email;

    let sqlGetTeachers = `SELECT t.id, t.name, t.email, t.phone, t.isModerator, c.name as major, t.isBlocked  FROM teachers as t LEFT JOIN courses as c ON t.course_id = c.id`;
    sqlGetTeachers =
        email && email !== ""
            ? sqlGetTeachers + " WHERE t.email = ?"
            : sqlGetTeachers;

    const [teachers] = await db.query(sqlGetTeachers, [email]);
    res.status(200).send(teachers);
});

router.get("/team", async (req, res) => {
    let sqlGetTeachers = `SELECT t.name, t.email, t.phone, t.image, t.whatsapp, t.facebook, t.phone, c.name as major FROM teachers as t LEFT JOIN courses as c ON t.course_id = c.id`;
    const [teachers] = await db.query(sqlGetTeachers);
    res.status(200).send(teachers);
});

router.put("/:id", [auth, admin], async (req, res) => {
    let { name, email, password } = req.body;
    if (name) {
        let sqlUpdateTeacherName = "UPDATE teachers SET name = ? WHERE id = ?";
        await db.query(sqlUpdateTeacherName, [name, req.params.id]);
    }

    if (email) {
        let sqlUpdateTeacherEmail =
            "UPDATE teachers SET email = ? WHERE id = ?";
        await db.query(sqlUpdateTeacherEmail, [email, req.params.id]);
    }

    if (password) {
        let sqlUpdateTeacherPass =
            "UPDATE teachers SET password = ? WHERE id = ?";
        const salt = await bcrypt.genSalt(10);
        password = await bcrypt.hash(password, salt);
        await db.query(sqlUpdateTeacherPass, [password, req.params.id]);
    }

    let sqlGetUpdatedTeacher =
        "SELECT t.id, t.name, t.email, t.phone, t.isModerator, c.name as major, t.isBlocked  FROM teachers as t LEFT JOIN courses as c ON t.course_id = c.id WHERE t.id = ?";
    const [teacher] = await db.query(sqlGetUpdatedTeacher, [req.params.id]);

    res.status(200).send({
        id: req.params.id,
        newTeacher: teacher[0],
    });
});

router.put("/block/:id", [auth, admin], async (req, res) => {
    const { isBlock } = req.body;
    const { id: teacherId } = req.params;
    let sqlUpdateTeacherBlockStatus =
        "update teachers set isBlocked = ? where id = ?";
    await db.query(sqlUpdateTeacherBlockStatus, [isBlock, teacherId]);

    let sqlGetUpdatedTeacher =
        "SELECT t.id, t.name, t.email, t.phone, t.isModerator, c.name as major, t.isBlocked  FROM teachers as t LEFT JOIN courses as c ON t.course_id = c.id WHERE t.id = ?";
    const [teacher] = await db.query(sqlGetUpdatedTeacher, [teacherId]);

    return res.status(200).send({
        id: teacherId,
        newTeacher: teacher[0],
    });
});

router.delete("/:id", [auth, admin], async (req, res) => {
    let sqlDeleteTeacher = "DELETE FROM teachers WHERE id = ? ";
    await db.query(sqlDeleteTeacher, [req.params.id]);
    res.status(200).send({ id: req.params.id });
});

module.exports = router;
