// src/services/notification.service.js
const nodemailer = require('nodemailer');

class NotificationService {
  static async sendEmail(to, subject, text) {
    // Simple transport pour dev : console
    console.log(`EMAIL -> to:${to} subject:${subject} text:${text}`);

    // Option : configure transport réel si tu as SMTP
    /*
    const transporter = nodemailer.createTransport({ host, port, auth: {...} });
    await transporter.sendMail({ from: 'noreply@mealapp', to, subject, text });
    */
  }

  static async sendPush(userId, payload) {
    // placeholder
    console.log(`PUSH -> user:${userId} payload:`, payload);
  }

  static async sendSms(phone, text) {
    console.log(`SMS -> ${phone} : ${text}`);
  }
}

module.exports = NotificationService;
