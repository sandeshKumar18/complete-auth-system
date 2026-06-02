import nodemailer from 'nodemailer';
import config from '../config/config.js';
import { refreshToken } from '../controller/auth.js';

const trasnporter = nodemailer.createTransport({
    service : 'gmail',
    auth : {
        type : 'Oauth2',
        user : config.GOOGLE_USER,
        clientId : config.GOOGLE_CLIENT_ID,
        clientSecret : config.GOOGLE_CLIENT_SECRET,
        refreshToken : config.GOOGLE_REFRESH_TOKEN
    },
});

trasnporter.verify( (error, success) => {
    if(error) {
        console.error('Error connecting to email server:')
    } else {
        console.log('Email server is ready to send message')
    }
});


// Function to send email
export const sendEmail = async (to, subject, text, html) => {
  try {
    const info = await transporter.sendMail({
      from: `"Your Name" <${config.GOOGLE_USER}>`, // sender address
      to, // list of receivers
      subject, // Subject line
      text, // plain text body
      html, // html body
    });

    console.log('Message sent: %s', info.messageId);
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

