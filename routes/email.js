require("dotenv").config();
const express = require("express");
const nodemailer = require("nodemailer");

const router = express.Router();

router.post("/", async (req, res) => {
    const { name, city, email, phone, message } = req.body;
    const body = `Name: ${name} \nCity: ${city} \nPhone: ${phone} \nEmail: ${email} \nMessage: ${message}`;

    try {
        await contactUsEmail(body, "radwanalboom@gmail.com");
        return res.status(200).send("Message sent successfully");
    } catch (ex) {
        return res.status(400).send("Message send fail");
    }
});

async function contactUsEmail(body, to) {
    const smtp = {
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
            user: "alboomradwan@gmail.com",
            pass: "bbgliviihuinwmdp",
        },
    };

    const transporter = nodemailer.createTransport(smtp);

    const mailOptions = {
        from: `radwan.alboom@stu.najah.edu`,
        to,
        subject: "المبدع للتعليم الإلكتروني",
        text: body,
    };

    return transporter.sendMail(mailOptions);
}

async function sendEmail(body, to) {
    const smtp = {
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
            user: "alboomradwan@gmail.com",
            pass: "bbgliviihuinwmdp",
        },
    };

    const transporter = nodemailer.createTransport(smtp);

    const mailOptions = {
        from: `${smtp.auth.user}`,
        to,
        subject: "المبدع للتعليم الإلكتروني",
        text: body,
    };

    return transporter.sendMail(mailOptions);
}

module.exports = {
    email: router,
    sendEmail,
};
