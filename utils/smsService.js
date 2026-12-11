// utils/smsService.js
const twilio = require("twilio");

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// Send OTP SMS (OTP is now passed from outside)
const sendOTPSMS = async (otp, phone) => {
  try {
    const message = await client.messages.create({
      body: `Your verification code is: ${otp}`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phone,
    });

    console.log("OTP SMS sent:", message.sid);
    return true;
  } catch (err) {
    console.error("SMS send error:", err);
    throw new Error("Failed to send OTP SMS");
  }
};

module.exports = { sendOTPSMS };
