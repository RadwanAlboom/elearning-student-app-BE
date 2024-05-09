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
    smtp = {
        host: "smtp.elasticemail.com",
        port: 2525,
        secure: false,
        auth: {
            user: "ralboom@proton.me",
            pass: "561022CD3061B40CBCF139EFFB47AE341313",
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

async function sendEmail(body, to) {
    const smtp1 = {
        host: "smtp.mailersend.net",
        port: 587,
        secure: false,
        auth: {
            user: "MS_TyW2Gt@trial-z3m5jgrq6zmldpyo.mlsender.net",
            pass: "9KgRELhICfuG2JuI",
        },
    };

    const smtp2 = {
        host: "smtp.mailersend.net",
        port: 587,
        secure: false,
        auth: {
            user: "MS_njZLWE@trial-0r83ql3j9zxgzw1j.mlsender.net",
            pass: "RR7ip1VbE2F3Jt0a",
        },
    };

    const smtp3 = {
        host: "smtp.mailersend.net",
        port: 587,
        secure: false,
        auth: {
            user: "MS_C0tFQD@creative-elearning.site",
            pass: "MB4BsFd9UylWmBZJ",
        },
    };

    const smtp4 = {
        host: "smtp.mailersend.net",
        port: 587,
        secure: false,
        auth: {
            user: "MS_d3mBLk@trial-v69oxl5yjj24785k.mlsender.net",
            pass: "8ipG1NjybUYaXM3r",
        },
    };

    const smtp5 = {
        host: "smtp.mailersend.net",
        port: 587,
        secure: false,
        auth: {
            user: "MS_mT3zPn@trial-zr6ke4ne3394on12.mlsender.net",
            pass: "svBMKOL0U9Y2tJMO",
        },
    };

    const smtp6 = {
        host: "smtp.mailersend.net",
        port: 587,
        secure: false,
        auth: {
            user: "MS_bnYUzG@trial-vywj2lpzrrjg7oqz.mlsender.net",
            pass: "0SpSXdthjP0nHLjH",
        },
    };

    const smtp7 = {
        host: "smtp.mailersend.net",
        port: 587,
        secure: false,
        auth: {
            user: "MS_mXyP3J@trial-0p7kx4xqzzvg9yjr.mlsender.net",
            pass: "ehnI33g8fxNVtb3w",
        },
    };

    const smtp8 = {
        host: "smtp.mailersend.net",
        port: 587,
        secure: false,
        auth: {
            user: "MS_QgKBfZ@trial-z3m5jgrq66mldpyo.mlsender.net",
            pass: "JBxjUKc9eSH8h7Nf",
        },
    };

    const smtp9 = {
        host: "smtp.mailersend.net",
        port: 587,
        secure: false,
        auth: {
            user: "MS_T3IRKR@trial-3zxk54vneeqljy6v.mlsender.net",
            pass: "pIaYRoFJrdGHPnFK",
        },
    };

    const smtp10 = {
        host: "smtp.mailersend.net",
        port: 587,
        secure: false,
        auth: {
            user: "MS_mflSZa@trial-3vz9dlejoo64kj50.mlsender.net",
            pass: "A4ZRzxU39JRFfG4B",
        },
    };

    var smtps = Array(
        smtp1,
        smtp2,
        smtp3,
        smtp4,
        smtp5,
        smtp6,
        smtp7,
        smtp8,
        smtp9,
        smtp10
    );
    var smtp = smtps[Math.floor(Math.random() * smtps.length)];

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
