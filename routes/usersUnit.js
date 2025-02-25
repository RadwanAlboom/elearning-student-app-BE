const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const moderatorAdmin = require("../middleware/moderatorAdmin");

const { db } = require("../db");
const boolean = require("joi/lib/types/boolean");

// get users of a unit
router.get("/:id", [auth, moderatorAdmin], async (req, res) => {
    const unitId = parseInt(req.params.id); 

    const isValidAction = await validateAction(req.user, unitId);
    if (!isValidAction) {
        return res.status(403).send('Access denied.');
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
    
    const isValidAction = await validateAction(req.user, unitId);
    if (!isValidAction) {
        return res.status(403).send('Access denied.');
    }

    let sqlAssignUserToUnit =
        "insert into user_chapter (user_id, chapter_id, payment, status) values (?, ?, ?, ?)";
    await db.query(sqlAssignUserToUnit, [userId, unitId, paymentAmount, "normal"]);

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
    return res.status(200).send({ id: userId });
});



router.get("/unit-group/:classCourseId", [auth, moderatorAdmin], async (req, res) => {
    const classCourseId = req.params.classCourseId;
    const excludeUnitId = parseInt(req.query.excludeUnitId) || 0;

    const sqlGetClassCourseUnits = "select id as value, name as label from chapters where classcourse_id = ?";
    const [units] = await db.query(sqlGetClassCourseUnits, [classCourseId]);
    const filteredUnits = units.filter(unit => unit.value !== excludeUnitId);
    return res.status(200).send(filteredUnits);
});

router.put("/assign-bulk-users/:unitId", [auth, moderatorAdmin], async (req, res) => {
    const unitId = parseInt(req.params.unitId);

    const isValidAction = await validateAction(req.user, unitId);
    if (!isValidAction) {
        return res.status(403).send('Access denied.');
    }

    const { selectedUnits } = req.body;
    const selectedUnitsIds = selectedUnits.map(selectedUnit => selectedUnit.value);
    const selectedUnitsNames = selectedUnits.map(selectedUnit => selectedUnit.label);

    const selectedUnitsUsersSql = "select distinct user_id from user_chapter where chapter_id in (?) and user_id not in (select user_id from user_chapter where chapter_id = ?)";
    const [selectedUnitsUsersIds] = await db.query(selectedUnitsUsersSql, [selectedUnitsIds, unitId]);

    if (selectedUnitsUsersIds.length === 0) {
        return res.status(200).send('Ok.');
    }

    const newUnitUsers = selectedUnitsUsersIds.map(userId => [unitId, userId.user_id, "bulk"]); 
    const insertNewUnitUsersSql = `INSERT INTO user_chapter (chapter_id, user_id, status) VALUES ?`;
    await db.query(insertNewUnitUsersSql, [newUnitUsers]);

    const insertUserChapterBulkHistorySql = "INSERT INTO user_chapter_bulk_history (text, chapter_id) VALUES (? , ?)";
    const text = selectedUnitsNames.join(",") + " :اضافة طلاب لهذه الوحدة من الفصول";
    await db.query(insertUserChapterBulkHistorySql, [text, unitId]);
    return res.status(200).send('Ok.');
});

router.delete("/delete-bulk-users/:unitId", [auth, moderatorAdmin], async (req, res) => {
    const unitId = parseInt(req.params.unitId);

    const isValidAction = await validateAction(req.user, unitId);
    if (!isValidAction) {
        return res.status(403).send('Access denied.');
    }

    const { selectedUnits } = req.body;
    const selectedUnitsIds = selectedUnits.map(selectedUnit => selectedUnit.value);
    const selectedUnitsNames = selectedUnits.map(selectedUnit => selectedUnit.label);

    const selectedUnitsUsersSql = "select distinct user_id from user_chapter where chapter_id in (?)";
    const [selectedUnitsUsersIds] = await db.query(selectedUnitsUsersSql, [selectedUnitsIds]);

    if (selectedUnitsUsersIds.length === 0) {
        return res.status(200).send('Ok.');
    }

    const usersIds = selectedUnitsUsersIds.map(userId => userId.user_id);
    const bulkDeleteUnitUsersSql = `delete from user_chapter where chapter_id = ? and user_id in (?) and status = ?`;
    await db.query(bulkDeleteUnitUsersSql, [unitId, usersIds, "bulk"]);

    const insertUserChapterBulkHistorySql = "INSERT INTO user_chapter_bulk_history (text, chapter_id) VALUES (? , ?)";
    const text = selectedUnitsNames.join(",") + " :حذف طلاب من هذه الوحدة من الفصول";
    await db.query(insertUserChapterBulkHistorySql, [text, unitId]);
    return res.status(200).send('Ok.');
});

router.get("/users-unit-bulk-history/:unitId", [auth, moderatorAdmin], async (req, res) => {
    const unitId = parseInt(req.params.unitId);

    const isValidAction = await validateAction(req.user, unitId);
    if (!isValidAction) {
        return res.status(403).send('Access denied.');
    }

    const page = parseInt(req.query.page) || 0; // Default to page 0
    const limit = parseInt(req.query.limit) || 10; // Default to limit 10
    
    // Calculate the offset
    const offset = page * limit;

    let queryParams = [];
    queryParams.push(unitId); 

    // Query to get paginated data and total count
    let countQuery = 'SELECT COUNT(*) AS totalUsersUnitBulkHistory FROM user_chapter_bulk_history where chapter_id = ?';
    const [result] = await db.query(countQuery, queryParams);

    let sqlGetUsersUnitBulkHistory = "SELECT * FROM user_chapter_bulk_history where chapter_id = ? order by created_date desc LIMIT ? OFFSET ?";
    queryParams.push(limit);
    queryParams.push(offset);
    const [usersUnitBulkHistory] = await db.query(sqlGetUsersUnitBulkHistory, queryParams);

    const totalUsersUnitBulkHistory = result[0].totalUsersUnitBulkHistory;
    const totalPages = Math.ceil(totalUsersUnitBulkHistory / limit);
    
    res.json({
        data: usersUnitBulkHistory,
        pagination: {
            totalUsersUnitBulkHistory,
            totalPages,
            page,
            limit
        }
    });
});

async function validateAction(user, unitId) {
    const { id: teacherId, isModerator } = user;
    if (isModerator) {
        const sqlGetUnitsOfTeacher = "SELECT c.id FROM chapters c JOIN classcourses cc ON c.classcourse_id = cc.id WHERE cc.teacher_id = ?";
        const [units] = await db.query(sqlGetUnitsOfTeacher, [teacherId]);
        if (!units.some(unit => unit.id === unitId)) {
            return false;
        }
    }

    return true;
}

module.exports = router;
