const express = require('express');
const nodemailer = require('nodemailer');
const multer = require('multer');
const path = require('path');

const app = express();
const PORT = 3000;

// Serve static HTML files from the Boxup folder
app.use(express.static(path.join(__dirname, 'Boxup')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Multer — memory storage, resume is optional, limit 10MB
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
});

// Gmail transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS
    }
});

// Verify transporter on startup
transporter.verify((err, success) => {
    if (err) console.error('Mail transporter error:', err.message);
    else console.log('Mail transporter ready');
});

// ─── Contact Form ────────────────────────────────────────────────────────────
app.post('/send-contact', async (req, res) => {
    const { name, email, phone, message } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({ success: false, message: 'Please fill in all required fields.' });
    }

    const mailOptions = {
        from: '"Boxup Website" <' + process.env.MAIL_USER + '',
        to: process.env.MAIL_USER,
        replyTo: email,
        subject: `New Contact Message from ${name}`,
        html: `
            <h2>New Contact Form Submission</h2>
            <table style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;">
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;width:160px;">Full Name</td><td style="padding:8px;border:1px solid #ddd;">${name}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Email</td><td style="padding:8px;border:1px solid #ddd;"><a href="mailto:${email}">${email}</a></td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Phone</td><td style="padding:8px;border:1px solid #ddd;">${phone || 'Not provided'}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Message</td><td style="padding:8px;border:1px solid #ddd;">${message.replace(/\n/g, '<br>')}</td></tr>
            </table>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        res.json({ success: true, message: 'Your message has been sent. We will get back to you shortly.' });
    } catch (err) {
        console.error('Contact mail error:', err.message);
        res.status(500).json({ success: false, message: 'Failed to send message: ' + err.message });
    }
});

// ─── Application Form ────────────────────────────────────────────────────────
// upload.single('resume') handles multipart — resume is optional (req.file may be undefined)
app.post('/send-application', (req, res, next) => {
    upload.single('resume')(req, res, (err) => {
        if (err) {
            console.error('Multer error:', err.message);
            return res.status(400).json({ success: false, message: 'File upload error: ' + err.message });
        }
        next();
    });
}, async (req, res) => {
    const { fullname, email, phone, position, country, state, cover } = req.body;

    console.log('Application received:', { fullname, email, position, country, state, hasFile: !!req.file });

    if (!fullname || !email || !position || !country || !state || !cover) {
        return res.status(400).json({ success: false, message: 'Please fill in all required fields.' });
    }

    const mailOptions = {
        from: '"Boxup Applications" <' + process.env.MAIL_USER + '',
        to: process.env.MAIL_USER,
        replyTo: email,
        subject: `New Job Application — ${position} — ${fullname}`,
        html: `
            <h2>New Job Application</h2>
            <table style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;">
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;width:160px;">Full Name</td><td style="padding:8px;border:1px solid #ddd;">${fullname}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Email</td><td style="padding:8px;border:1px solid #ddd;"><a href="mailto:${email}">${email}</a></td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Phone</td><td style="padding:8px;border:1px solid #ddd;">${phone || 'Not provided'}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Position</td><td style="padding:8px;border:1px solid #ddd;">${position}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Country</td><td style="padding:8px;border:1px solid #ddd;">${country}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">State / Province</td><td style="padding:8px;border:1px solid #ddd;">${state}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Cover Letter</td><td style="padding:8px;border:1px solid #ddd;">${cover.replace(/\n/g, '<br>')}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Resume</td><td style="padding:8px;border:1px solid #ddd;">${req.file ? req.file.originalname : 'Not uploaded'}</td></tr>
            </table>
        `,
        attachments: req.file ? [{
            filename: req.file.originalname,
            content: req.file.buffer,
            contentType: req.file.mimetype
        }] : []
    };

    try {
        await transporter.sendMail(mailOptions);
        res.json({ success: true, message: 'Your application has been submitted. Our HR team will be in touch if you are shortlisted.' });
    } catch (err) {
        console.error('Application mail error:', err.message);
        res.status(500).json({ success: false, message: 'Failed to send application: ' + err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Boxup server running at http://localhost:${PORT}`);
});
