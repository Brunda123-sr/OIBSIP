const nodemailer = require("nodemailer");

let transporter;

const getTransporter = () => {
    if (!transporter) {
        const port = Number(process.env.SMTP_PORT) || 465;

        transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port,
            secure: port === 465,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });
    }

    return transporter;
};

const sendEmail = async ({ to, subject, text }) => {
    if (!process.env.SMTP_HOST) {
        if (process.env.NODE_ENV === "production") {
            throw new Error("SMTP_HOST is not set");
        }

        console.log(`\n--- Email (not sent, SMTP_HOST is empty) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n---\n`);
        return;
    }

    await getTransporter().sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to,
        subject,
        text
    });
};

const sendVerificationEmail = (user, token) =>
    sendEmail({
        to: user.email,
        subject: "Verify your email address",
        text: `Hello ${user.name},\n\nOpen this link to verify your email address and start ordering:\n${process.env.CLIENT_URL}/verify-email?token=${token}\n\nThe link works for 24 hours. If you did not create this account, ignore this email.`
    });

const sendResetEmail = (user, token) =>
    sendEmail({
        to: user.email,
        subject: "Reset your password",
        text: `Hello ${user.name},\n\nOpen this link to choose a new password:\n${process.env.CLIENT_URL}/reset-password?token=${token}\n\nThe link works for 30 minutes. If you did not ask for this, ignore this email.`
    });

const sendLowStockEmail = (to, items) =>
    sendEmail({
        to,
        subject: `Low stock: ${items.length} item${items.length === 1 ? "" : "s"} to restock`,
        text: `These items are below their stock threshold:\n\n${items
            .map((item) => `- ${item.name} (${item.category}): ${item.stock} left, threshold ${item.threshold}`)
            .join("\n")}\n\nUpdate the stock here: ${process.env.CLIENT_URL}/admin/inventory`
    });

module.exports = { sendVerificationEmail, sendResetEmail, sendLowStockEmail };
