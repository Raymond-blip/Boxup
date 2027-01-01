const nodemailer = require('nodemailer');
const Busboy = require('busboy');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS
    }
});

function parseMultipart(event) {
    return new Promise((resolve, reject) => {
        const fields = {};
        let fileBuffer = null;
        let fileName = null;
        let fileMime = null;
        const chunks = [];

        const busboy = Busboy({
            headers: { 'content-type': event.headers['content-type'] || event.headers['Content-Type'] }
        });

        busboy.on('field', (name, value) => {
            fields[name] = value;
        });

        busboy.on('file', (name, file, info) => {
            fileName = info.filename;
            fileMime = info.mimeType;
            file.on('data', (chunk) => chunks.push(chunk));
            file.on('end', () => {
                if (chunks.length > 0) fileBuffer = Buffer.concat(chunks);
            });
        });

        busboy.on('finish', () => resolve({ fields, fileBuffer, fileName, fileMime }));
        busboy.on('error', reject);

        const body = event.isBase64Encoded
            ? Buffer.from(event.body, 'base64')
            : Buffer.from(event.body || '');

        busboy.write(body);
        busboy.end();
    });
}

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: JSON.stringify({ success: false, message: 'Method not allowed' }) };
    }

    let fields, fileBuffer, fileName, fileMime;

    try {
        ({ fields, fileBuffer, fileName, fileMime } = await parseMultipart(event));
    } catch (err) {
        return { statusCode: 400, body: JSON.stringify({ success: false, message: 'Could not parse form data: ' + err.message }) };
    }

    const { fullname, email, phone, position, country, state, cover } = fields;

    if (!fullname || !email || !position || !country || !state || !cover) {
        return { statusCode: 400, body: JSON.stringify({ success: false, message: 'Please fill in all required fields.' }) };
    }

    const mailOptions = {
        from: '"Boxup Applications" <' + process.env.MAIL_USER + '>',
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
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Resume</td><td style="padding:8px;border:1px solid #ddd;">${fileName || 'Not uploaded'}</td></tr>
            </table>
        `,
        attachments: fileBuffer ? [{
            filename: fileName,
            content: fileBuffer,
            contentType: fileMime
        }] : []
    };

    try {
        await transporter.sendMail(mailOptions);
        return {
            statusCode: 200,
            body: JSON.stringify({ success: true, message: 'Your application has been submitted. Our HR team will be in touch if you are shortlisted.' })
        };
    } catch (err) {
        console.error('Application mail error:', err.message);
        return {
            statusCode: 500,
            body: JSON.stringify({ success: false, message: 'Failed to send application: ' + err.message })
        };
    }
};
