const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const { db } = require("../db");

// get users of a unit
router.get("/:id", [auth, admin], async (req, res) => {
    let sqlGetUsersUnit =
        "SELECT u.id, u.name, u.email, uc.payment FROM users as u INNER JOIN user_chapter as uc ON u.id = uc.user_id where chapter_id = ?";

    let [users] = await db.query(sqlGetUsersUnit, [req.params.id]);
    res.status(200).send(users);
});

// get all users except users assigned to a unit for serach filter in users unit page
router.get("/:id/users", [auth, admin], async (req, res) => {
    const email = req.query.email;
    const id = req.params.id;

    if (!email || email === "") {
        return res.status(200).send([]);
    }

    let sqlGetUsers =
        "select * from users where lower(email) like ? and not exists (select * from user_chapter where chapter_id = ? and user_id = users.id)";

    let [users] = await db.query(sqlGetUsers, [
        "%" + email.toLowerCase() + "%",
        id,
    ]);
    return res.status(200).send(users);
});

// get all users  assigned to a unit for serach filter table in users unit page
router.get("/:id/assigned-users", [auth, admin], async (req, res) => {
    const email = req.query.email;
    const id = req.params.id;

    let sqlGetUsers =
        "SELECT u.id, u.name, u.email, uc.payment FROM users as u INNER JOIN user_chapter as uc ON lower(u.email) like ? and u.id = uc.user_id where chapter_id = ?";

    let [users] = await db.query(sqlGetUsers, [
        "%" + email.toLowerCase() + "%",
        id,
    ]);
    return res.status(200).send(users);
});

// assign a user to a unit
router.post("/users", [auth, admin], async (req, res) => {
    const { userId, unitId, paymentAmount } = req.body;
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
