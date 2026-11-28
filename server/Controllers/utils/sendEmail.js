const nodemailer = require('nodemailer');

const sendEmail = async (to, messageHtml, subject) => {
  try {
    const transporter = nodemailer.createTransport({
      host: '127.0.0.1',
      port: 25,
      secure: false, // для 25 порту завжди false
      ignoreTLS: true
    });

    const mailOptions = {
      from: `"Baylap - інтернет магазин" <info@baylap.com>`,
      to,
      subject,
      html: messageHtml,
    };

    await transporter.sendMail(mailOptions);

    return {
      status: 200,
      message: 'Лист успішно надіслано',
    };
  } catch (error) {
    console.log('Помилка відправлення на пошту', error);
    return {
      status: 500,
      message: `Помилка під час надсилання листа: ${error.message}`,
    };
  }
};

module.exports = sendEmail;
