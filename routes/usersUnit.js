const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const moderatorAdmin = require("../middleware/moderatorAdmin");

const { db } = require("../db");

// get users of a unit
router.get("/:id", [auth, moderatorAdmin], async (req, res) => {
    const unitId = parseInt(req.params.id); 
    const { id: teacherId, isModerator } = req.user;
    if (isModerator) {
        const sqlGetUnitsOfTeacher = "SELECT c.id FROM chapters c JOIN classcourses cc ON c.classcourse_id = cc.id WHERE cc.teacher_id = ?";
        const [units] = await db.query(sqlGetUnitsOfTeacher, [teacherId]);
        if (!units.some(unit => unit.id === unitId)) {
            return res.status(403).send('Access denied.');
        }
    }


    const page = parseInt(req.query.page) || 0; // Default to page 0
    const limit = parseInt(req.query.limit) || 10; // Default to limit 10
    
    // Calculate the offset
    const offset = page * limit;

    // Query to get paginated data and total count
    let countQuery = 'SELECT COUNT(*) AS totalUsersUnit FROM user_chapter where chapter_id = ?';
    const [result] = await db.query(countQuery, [unitId]);

    const totalUsersUnit = result[0].totalUsersUnit;
    const totalPages = Math.ceil(totalUsersUnit / limit);
    
    let sqlGetUsersUnit =
        "SELECT u.id, u.name, u.email, uc.payment FROM users as u INNER JOIN user_chapter as uc ON u.id = uc.user_id where chapter_id = ? LIMIT ? OFFSET ?";

    let [usersUnit] = await db.query(sqlGetUsersUnit, [unitId, limit, offset]);

    res.json({
        data: usersUnit,
        pagination: {
            totalUsersUnit,
            totalPages,
            page,
            limit
        }
    });
});

// get all users except users assigned to a unit for serach filter in users unit page
router.get("/:id/users", [auth, moderatorAdmin], async (req, res) => {
    const email = req.query.email;
    const id = req.params.id;

    const page = parseInt(req.query.page) || 0; // Default to page 0
    const limit = parseInt(req.query.limit) || 10; // Default to limit 10
    
    // Calculate the offset
    const offset = page * limit;

    if (!email || email === "") {
        return res.status(200).send([]);
    }

    let sqlGetUsers =
        "select * from users where lower(email) like ? and not exists (select * from user_chapter where chapter_id = ? and user_id = users.id) LIMIT ? OFFSET ?";

    let [users] = await db.query(sqlGetUsers, ["%" + email.toLowerCase() + "%", id, limit, offset]);
    return res.status(200).send(users);
});

// get all users  assigned to a unit for serach filter table in users unit page
router.get("/:id/assigned-users", [auth, moderatorAdmin], async (req, res) => {
    const email = req.query.email;
    const id = req.params.id;

    const page = parseInt(req.query.page) || 0; // Default to page 0
    const limit = parseInt(req.query.limit) || 10; // Default to limit 10
    
    // Calculate the offset
    const offset = page * limit;

    // Query to get paginated data and total count
    let countQuery = 'SELECT COUNT(*) AS totalUsersUnit FROM users as u INNER JOIN user_chapter as uc ON lower(u.email) like ? and u.id = uc.user_id where chapter_id = ?';
    const [result] = await db.query(countQuery, ["%" + email.toLowerCase() + "%", id]);

    const totalUsersUnit = result[0].totalUsersUnit;
    const totalPages = Math.ceil(totalUsersUnit / limit);

    let sqlGetUsers =
        "SELECT u.id, u.name, u.email, uc.payment FROM users as u INNER JOIN user_chapter as uc ON lower(u.email) like ? and u.id = uc.user_id where chapter_id = ? LIMIT ? OFFSET ?";

    let [users] = await db.query(sqlGetUsers, ["%" + email.toLowerCase() + "%", id, limit, offset]);
    
    res.json({
        data: users,
        pagination: {
            totalUsersUnit,
            totalPages,
            page,
            limit
        }
    });
});

// assign a user to a unit
router.post("/users", [auth, moderatorAdmin], async (req, res) => {
    const { userId, unitId, paymentAmount } = req.body;
    const { id: teacherId, isModerator } = req.user;
    if (isModerator) {
        const sqlGetUnitsOfTeacher = "SELECT c.id FROM chapters c JOIN classcourses cc ON c.classcourse_id = cc.id WHERE cc.teacher_id = ?";
        const [units] = await db.query(sqlGetUnitsOfTeacher, [teacherId]);
        if (!units.some(unit => unit.id === unitId)) {
            return res.status(403).send('Access denied.');
        }
    }


    let sqlAssignUserToUnit =
        "insert into user_chapter (user_id, chapter_id, payment) values (?, ?, ?)";
    await db.query(sqlAssignUserToUnit, [userId, unitId, paymentAmount]);

    let sqlGetAddedUser = "select * from users where id = ?";
    const [rows] = await db.query(sqlGetAddedUser, [userId]);
    rows[0].payment = paymentAmount;
    return res.status(200).send(rows[0]);
});

//unassign a user from a unit
router.delete("/users", [auth, admin], async (req, res) => {
    const { userId, unitId } = req.body;
    let sqlUnassignUserFromUnit =
        "delete from user_chapter where user_id = ? and chapter_id = ?";
    await db.query(sqlUnassignUserFromUnit, [userId, unitId]);
    res.status(200).send({ id: userId });
});

module.exports = router;
