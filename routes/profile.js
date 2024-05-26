const express = require("express");
const bcrypt = require("bcryptjs");
const router = express.Router();
const { db } = require("../db");
const auth = require("../middleware/auth");
const moderatorAdmin = require("../middleware/moderatorAdmin");

router.get("/:id", auth, async (req, res) => {
    let sqlGetUser = "SELECT * FROM users WHERE id= ?";
    const [user] = await db.query(sqlGetUser, [req.params.id]);

    if (user && user.length > 0) {
        return res.status(200).send(user[0]);
    }

    let sqlGetTeacher = "SELECT * FROM teachers WHERE id= ?";
    const [teacher] = await db.query(sqlGetTeacher, [req.params.id]);

    if (teacher && teacher.length > 0) {
        let sqlGetMajor = "SELECT * FROM courses WHERE id = ?";
        const [course] = await db.query(sqlGetMajor, [teacher[0].course_id]);
        teacher[0].major = course[0].name;
        return res.status(200).send(teacher[0]);
    }

    return res.status(400).send("Invalid user.");
});
router.get("/recevier/:id", auth, async (req, res) => {
    let sqlGetUser = "SELECT * FROM users WHERE id= ?";
    const [user] = await db.query(sqlGetUser, [req.params.id]);

    if (user && user.length > 0) {
        return res.status(200).send(user[0]);
    }

    let sqlGetTeacher = "SELECT * FROM teachers WHERE id= ?";
    const [teacher] = await db.query(sqlGetTeacher, [req.params.id]);

    if (teacher && teacher.length > 0) {
        let sqlGetMajor = "SELECT * FROM courses WHERE id = ?";
        const [course] = await db.query(sqlGetMajor, [teacher[0].course_id]);
        teacher[0].major = course[0].name;
        return res.status(200).send(teacher[0]);
    }

    return res.status(400).send("Invalid user.");
});

router.get("/teacher/:id", auth, async (req, res) => {
    let sqlGetProfile = "SELECT * FROM teachers WHERE id= ?";
    let sqlGetMajor = "SELECT * FROM courses WHERE id = ?";
    7;
    const [profile] = await db.query(sqlGetProfile, [req.params.id]);
    const [course] = await db.query(sqlGetMajor, [profile[0].course_id]);
    profile[0].major = course[0].name;
    res.status(200).send(profile[0]);
});

router.put("/:id", auth, async (req, res) => {
    let { url, publicId } = req.body;

    //if teacher
    if (req.user.isModerator) {
        let sqlUpdateImage = `UPDATE teachers SET image = ?, imageId = ?  WHERE id = ?`;
        await db.query(sqlUpdateImage, [url, publicId, req.params.id]);
        res.status(200).send({ newImg: url, newImgId: publicId });
        // if user
    } else {
        let sqlUpdateImage = `UPDATE users SET image = ?, imageId = ?  WHERE id = ?`;
        await db.query(sqlUpdateImage, [url, publicId, req.params.id]);
        res.status(200).send({ newImg: url, newImgId: publicId });
    }
});

router.put("/password/:id", auth, async (req, res) => {
    const salt = await bcrypt.genSalt(10);
    req.body.password = await bcrypt.hash(req.body.password, salt);
    if (req.user.isModerator) {
        let sqlUpdatePass = `UPDATE teachers SET password = ? WHERE id = ?`;
        await db.query(sqlUpdatePass, [req.body.password, req.params.id]);
    } else {
        let sqlUpdatePass = `UPDATE users SET password = ? WHERE id = ?`;
        await db.query(sqlUpdatePass, [req.body.password, req.params.id]);
    }
    res.status(200).send("ok");
});

router.put(
    "/teacher/contact-method",
    [auth, moderatorAdmin],
    async (req, res) => {
        const { whatsLink, facebookLink, phone } = req.body;
        console.log(whatsLink, facebookLink, phone);
        if (whatsLink && whatsLink != "") {
            let sqlUpdateWhats = `UPDATE teachers SET whatsapp = ? WHERE id = ?`;
            await db.query(sqlUpdateWhats, [whatsLink, req.user.id]);
        }

        if (facebookLink && facebookLink != "") {
            let sqlUpdateFacebook = `UPDATE teachers SET facebook = ? WHERE id = ?`;
            await db.query(sqlUpdateFacebook, [facebookLink, req.user.id]);
        }

        if (phone && phone != "") {
            let sqlUpdatePhone = `UPDATE teachers SET phone = ? WHERE id = ?`;
            await db.query(sqlUpdatePhone, [phone, req.user.id]);
        }

        let sqlGetNewProfileInfo = `SELECT * FROM teachers WHERE id = ?`;
        const [row] = await db.query(sqlGetNewProfileInfo, [req.user.id]);
        const newProfileInfo = row[0];

        res.status(200).send({
            newWhatsLink: newProfileInfo.whatsapp,
            newFacebookLink: newProfileInfo.facebook,
            newPhone: newProfileInfo.phone,
        });
    }
);

// function removeFile(filePath) {
//     fs.unlink(filePath, function (err) {
//         let error = null;
//         if (err && err.code == 'ENOENT') {
//             // file doens't exist
//             console.info("File doesn't exist, won't remove it.");
//             error = err;
//         } else if (err) {
//             // other errors, e.g. maybe we don't have enough permission
//             console.error('Error occurred while trying to remove file');
//             error = err;
//         }

//         return error;
//     });
// }

module.exports = router;
