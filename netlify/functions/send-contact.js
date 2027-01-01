const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS
    }
});

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: JSON.stringify({ success: false, message: 'Method not allowed' }) };
    }

    let body;
    try {
        body = JSON.parse(event.body);
    } catch (e) {
        return { statusCode: 400, body: JSON.stringify({ success: false, message: 'Invalid request body.' }) };
    }

    const { name, email, phone, message } = body;

    if (!name || !email || !message) {
        return { statusCode: 400, body: JSON.stringify({ success: false, message: 'Please fill in all required fields.' }) };
    }

    const mailOptions = {
        from: '"Boxup Website" <' + process.env.MAIL_USER + '>',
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
        return {
            statusCode: 200,
            body: JSON.stringify({ success: true, message: 'Your message has been sent. We will get back to you shortly.' })
        };
    } catch (err) {
        console.error('Contact mail error:', err.message);
        return {
            statusCode: 500,
            body: JSON.stringify({ success: false, message: 'Failed to send message: ' + err.message })
        };
    }
};
