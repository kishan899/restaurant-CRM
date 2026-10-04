import nodemailer from 'nodemailer';

export const sendPasswordResetEmail = async (email, token) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM, OWNER_APP_URL } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !SMTP_FROM) {
    throw new Error('SMTP settings are incomplete.');
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: SMTP_SECURE === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  const appUrl = (OWNER_APP_URL || 'http://localhost:5173').replace(/\/$/, '');
  const resetUrl = `${appUrl}/reset-password/${token}`;

  await transporter.sendMail({
    from: SMTP_FROM,
    to: email,
    subject: 'Reset your DineDesk password',
    text: `Use this link to reset your password. It expires in 30 minutes: ${resetUrl}`,
    html: `<p>We received a request to reset your DineDesk password.</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires in 30 minutes. If you did not request this, you can ignore this email.</p>`,
  });
};
