const express = require('express');
const nodemailer = require('nodemailer');

const router = express.Router();

router.post('/', (req, res) => {
    const { name, city, email, phone, message } = req.body;
    const transporter = nodemailer.createTransport({
        host: 'smtp-relay.brevo.com',
        port: 587,
        secure: false,
        auth: {
            user: 'radwanalboom@gmail.com',
            pass: 'DxjmrqW0BzVnpHvI',
        },
    });


    const mailOptions = {
        from: `<${email}>`,
        to: `radwan.alboom@stu.najah.edu`,
        subject: 'المبدع للتعليم الالكتروني',
        text: `Name: ${name} \nCity: ${city} \nPhone: ${phone} \nEmail: ${email} \nMessage: ${message}`,
    };

    transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            return res.status(400).send('Message send fail');
        }

        return res.status(200).send('Message sent successfully');
    });

});

module.exports = router;
