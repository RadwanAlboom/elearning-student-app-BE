const { db } = require("./db");
const registerLoginNotification = async (user) => {
    let sqlInsertLoginNotification = "";

    if (user.role === "moderator") {
        sqlInsertLoginNotification =
            "INSERT INTO usernotifications (teacher_id, name, description, type) VALUES (?, ?, ?, ?)";
    } else {
        let sqlGetUser = "select * from users where id = ?";

        const [users] = await db.query(sqlGetUser, [user.id]);
        if (users && users.length && users[0].login_count > 1) {
            return;
        }

        sqlInsertLoginNotification =
            "INSERT INTO usernotifications (user_id, name, description, type) VALUES (?, ?, ?, ?)";
    }

    await db.query(sqlInsertLoginNotification, [
        user.id,
        `${user.name} تسجيل دخول`,
        "تم تسجيل الدخول مرة اخرى مرحبا بك",
        user.type,
    ]);
};

const unassignStudentFromUnitNotification = async (userId, unitId) => {
    let sqlGetUnit = "select * from chapters where id = ?";
    const [unit] = await db.query(sqlGetUnit, [unitId]);

    let unassignStudentFromUnitNotification =
        "INSERT INTO usernotifications (user_id, name, description, type) VALUES (?, ?, ?, ?)";
    await db.query(unassignStudentFromUnitNotification, [
        userId,
        "اشعار ازالة وحدة مساق",
        `(${unit[0].name}) لقد تم ازالتك من هذه الوحدة`,
        "unit",
    ]);
};

const assignStudentToUnitNotification = async (userId, unitId) => {
    let sqlGetUnit = "select * from chapters where id = ?";
    const [unit] = await db.query(sqlGetUnit, [unitId]);

    let assignStudentToUnitNotification =
        "INSERT INTO usernotifications (user_id, name, description, type) VALUES (?, ?, ?, ?)";
    await db.query(assignStudentToUnitNotification, [
        userId,
        "اشعار اضافة وحدة مساق",
        `(${unit[0].name}) لقد تم اضافتك الى هذه الوحدة`,
        "unit",
    ]);
};

const registerRequestNotification = async ({ name, email, type }) => {
    sqlGetId = "SELECT * FROM users WHERE isAdmin = ?";
    const [getID] = await db.query(sqlGetId, 1);

    let sqlInsertLoginNotification =
        "INSERT INTO usernotifications (user_id, name, description, type) VALUES (?, ?, ?, ?)";

    try {
        await db.query(sqlInsertLoginNotification, [
            getID[0].id,
            `${name} request to join`,
            `${name} with this email ( ${email} ) sent a join request`,
            type,
        ]);
    } catch (err) {
        console.log(err);
    }
};

const fraudNotiofication = async (email) => {
    sqlGetAdmins = "SELECT id FROM users WHERE isAdmin = ?";
    const [admins] = await db.query(sqlGetAdmins, 1);

    let sqlInsertFraudNotification =
        "INSERT INTO usernotifications (user_id, name, description, type) VALUES (?, ?, ?, ?)";

    for (var admin of admins) {
        await db.query(sqlInsertFraudNotification, [
            admin.id,
            `Fraud Detection`,
            `⚠️ User with this email ( ${email} ) opened dev tools`,
            'fraud',
        ]);
    }
};

module.exports = {
    registerLoginNotification,
    registerRequestNotification,
    unassignStudentFromUnitNotification,
    assignStudentToUnitNotification,
    fraudNotiofication
};
