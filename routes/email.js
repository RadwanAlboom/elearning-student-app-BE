require("dotenv").config();
const express = require("express");
const nodemailer = require("nodemailer");

const router = express.Router();

router.post("/", async (req, res) => {
    const { name, city, email, phone, message } = req.body;
    const body = `Name: ${name} \nCity: ${city} \nPhone: ${phone} \nEmail: ${email} \nMessage: ${message}`;

    try {
        await sendEmail(body, 'radwanalboom@gmail.com');
        return res.status(200).send("Message sent successfully");
    } catch (ex) {
        return res.status(400).send("Message send fail");
    }
});

async function sendEmail(body, to) {

    const transporter = nodemailer.createTransport({
        host: "smtp.elasticemail.com",
        port: 2525,
        secure: false,
        auth: {
            user: "ralboom@proton.me",
            pass: "561022CD3061B40CBCF139EFFB47AE341313",
        },
    });

    const mailOptions = {
        from: `${process.env.RADWAN_EMAIL}`,
        to,
        subject: "المبدع للتعليم الالكتروني",
        text: body,
    };

    return transporter.sendMail(mailOptions);
}

module.exports = {
    email: router,
    sendEmail,
};
