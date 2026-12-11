const nodemailer = require("nodemailer");
const { generateEmailHTML } = require("./emailTemplate");
const { orderStatus } = require("./orderStatus");
const CryptoJS = require("crypto-js");

exports.generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

exports.generateOTP4 = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

exports.hashOtp = (otp) => {
  return CryptoJS.SHA256(otp).toString(CryptoJS.enc.Hex);
};

exports.verifyOtp = (plainOtp, hashedOtp) => {
  return this.hashOtp(plainOtp) === hashedOtp;
};

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

exports.sendOTPEmail = async (email, otp, greeting = "Hello") => {
  // just classes, no inline style
  const contentHTML = `
    <p class="x7-text">${greeting},</p>
    <p class="x7-text">Here is your verification code for X7 account:</p>
    <div class="x7-otp-wrapper">
      <span class="x7-otp">${otp}</span>
    </div>
    <p class="x7-text x7-disclaimer">This OTP is valid for 10 minutes. If you didn’t request it, just ignore this email.</p>
  `;

  const html = generateEmailHTML("Your OTP Code", contentHTML);

  const mailOptions = {
    from: `"X7" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "Your OTP Code",
    html,
  };

  await transporter.sendMail(mailOptions);
  // console.log(`OTP ${otp} sent to ${email}`);
};

// for admin----------------------------------------------------------------------------------
exports.sendWelcomeEmail = async (email, fullName = "", password = "") => {
  const greeting = fullName ? `Hello ${fullName}` : "Hello";

  // build the content
  let contentHTML = `
    <p class="x7-text">${greeting},</p>
    <p class="x7-text">
      Welcome to <strong>X-7</strong>! Your account has been created successfully.
    </p>`;

  // if password was provided, include it in the email
  if (password) {
    contentHTML += `
      <p class="x7-text">
        Here is your login password:
         <div class="x7-otp-wrapper"> 
         <span class="x7-otp">${password}</span>
      </div>
      </p>
      <p class="x7-text">
        Please keep this password safe and change it after your first login.
      </p>`;
  }

  contentHTML += `
    <p class="x7-text x7-disclaimer">
      If you did not sign up for this account, please ignore this email.
    </p>
  `;

  // wrap in your template generator
  const html = generateEmailHTML("Welcome to X-7", contentHTML);

  const mailOptions = {
    from: `"X7" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "Welcome to X-7 🎉",
    html,
  };

  await transporter.sendMail(mailOptions);
};
exports.sendRoleWelcomeEmail = async (email, fullName = "", role, otp) => {
  const greeting = fullName ? `${fullName}` : "Hello";

  // Role-specific message
  let roleMessage = "";
  if (role === "Merchant") {
    roleMessage = `Your merchant account has been created successfully. You can now manage your store, items, and orders from your dashboard.`;
  } else if (role === "Customer") {
    roleMessage = `Your customer account has been created successfully. You can now explore our platform and place your first order.`;
  } else if (role === "Driver") {
    roleMessage = `Your driver account has been created successfully. You can now view assigned deliveries and manage your routes.`;
  } else {
    roleMessage = `Your account has been created successfully.`;
  }

  // Inner content (like your OTP version)
  let contentHTML = `
    <p class="x7-text">${greeting},</p>
    <p class="x7-text">
      Welcome to <strong>X-7</strong>! ${roleMessage}
    </p>

    <p class="x7-text">
      Here are your login credentials:
    </p>

    <div class="x7-otp-wrapper" style="margin: 16px 0;">
      <p style="margin: 8px 0; font-size: 16px;"><strong>Email:</strong> ${email}</p>
      <p style="margin: 8px 0; font-size: 16px;"><strong>OTP:</strong> ${otp}</p>
    </div>

    <p class="x7-text">
      Please login and change your password after first login for security purposes.
    </p>

    <p class="x7-text x7-disclaimer">
      If you didn’t expect this email, you can safely ignore it.
    </p>
  `;

  // Use your existing email template wrapper
  const html = generateEmailHTML(
    `Welcome to X-7 — ${role} Account`,
    contentHTML
  );

  const mailOptions = {
    from: `"X7" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `Welcome to X-7 🎉 — ${role} Account Created`,
    html,
  };

  await transporter.sendMail(mailOptions);
};

// ----------------------------------------------------------------------------------------------------

exports.sendWelcomeWithOTPEmail = async (email, otp, fullName = "") => {
  const greeting = fullName ? `${fullName}` : "Hello";

  let contentHTML = `
    <p class="x7-text">${greeting},</p>
    <p class="x7-text">
      Welcome to <strong>X-7</strong>! Your account has been created successfully.
    </p>

    <p class="x7-text">
      Here is your verification code for X7 account:
    </p>
    <div class="x7-otp-wrapper">
      <span class="x7-otp">${otp}</span>
    </div>

    <p class="x7-text x7-disclaimer">
      This OTP is valid for 10 minutes. If you didn’t request it, just ignore this email.
    </p>
  `;

  // wrap in your template generator
  const html = generateEmailHTML("Welcome to X-7", contentHTML);

  const mailOptions = {
    from: `"X7" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "Welcome to X-7 🎉 & Your OTP Code",
    html,
  };

  await transporter.sendMail(mailOptions);
};

/**
 * Send order email to customer and merchant.
 * @param {string} customerEmail
 * @param {string} customerName
 * @param {string} merchantEmail
 * @param {string} merchantName
 * @param {Array} orderDetails
 * @param {string} status
 */

exports.sendOrderEmail = async (
  customerEmail,
  customerName,
  merchantEmail,
  merchantName,
  orderDetails,
  status,
  merchantOrder = null // pass subtotal, tip, tax, fees, totalAmount
) => {
  const timelineImage = orderStatus(status);

  const itemsHTML = orderDetails
    .map((it) => {
      const addOnsHTML = it.selectedAddOns?.length
        ? `<tr>
              <td colspan="5" style="padding-left:20px;">
                <strong>Add-ons:</strong>
                <ul style="margin:0;padding-left:20px;">
                  ${it.selectedAddOns
          .map(
            (a) =>
              `<li>${a.addOnName} x${a.quantity
              } ($${a.addOnPrice.toFixed(2)})</li>`
          )
          .join("")}
                </ul>
              </td>
            </tr>`
        : "";

      return `
<tr style="border-bottom:1px solid #ddd;">
  <td style="padding:5px; width:70px;">
    <img src="${it.itemPic}" alt="${it.itemName
        }" style="max-width:60px;border-radius:4px;">
  </td>
  <td style="padding:5px;">
    <strong>${it.itemName}</strong>
    ${it.itemVariantName ? `<br>Variant: ${it.itemVariantName}` : ""}
  </td>
  <td style="padding:5px; text-align:center;">$${it.unitBasePrice.toFixed(
          2
        )}</td>
  <td style="padding:5px; text-align:center;">${it.quantity}</td>
  <td style="padding:5px; text-align:right;">$${(
          it.unitBasePrice * it.quantity
        ).toFixed(2)}</td>
</tr>
${addOnsHTML}
`;
    })
    .join("");

  let totalsHTML = "";
  if (merchantOrder) {
    const feeTotal =
      merchantOrder.fees?.reduce((s, f) => s + Number(f.amount || 0), 0) || 0;

    totalsHTML = `
<table width="100%" style="margin-top:15px;">
  <tr>
    <td style="text-align:right;">Subtotal:</td>
    <td style="text-align:right;">$${merchantOrder.subtotal.toFixed(2)}</td>
  </tr>
  <tr>
    <td style="text-align:right;">Tip:</td>
    <td style="text-align:right;">$${merchantOrder.tip.toFixed(2)}</td>
  </tr>
  <tr>
    <td style="text-align:right;">Tax:</td>
    <td style="text-align:right;">$${merchantOrder.tax.toFixed(2)}</td>
  </tr>
  <tr>
    <td style="text-align:right;">Delivery / Other Fees:</td>
    <td style="text-align:right;">$${feeTotal.toFixed(2)}</td>
  </tr>
  <tr>
    <td style="text-align:right; font-weight:bold;">Total Amount:</td>
    <td style="text-align:right; font-weight:bold;">$${merchantOrder.totalAmount.toFixed(
      2
    )}</td>
  </tr>
</table>
`;
  }

  const customerMessages = {
    CREATED: `You have successfully placed an order.`,
    ACCEPTED: `Your order has been accepted by the merchant.`,
    IN_PREP: `Your order is being prepared.`,
    READY_FOR_PICKUP: `Your order is ready for pickup.`,
    PICKED_UP: `Your order has been picked up by the delivery person.`,
    IN_TRANSIT: `Your order is on the way.`,
    DELIVERED: `Your order has been delivered.`,
    COMPLETED: `Your order has been completed.`,
    CANCELLED: `Your order has been cancelled.`,
  };

  const merchantMessages = {
    CREATED: `A new order has been placed.`,
    ACCEPTED: `You have accepted this order.`,
    IN_PREP: `The order is being prepared.`,
    READY_FOR_PICKUP: `The order is ready for pickup.`,
    PICKED_UP: `The order has been picked up by delivery.`,
    IN_TRANSIT: `The order is in transit.`,
    DELIVERED: `The order has been delivered to the customer.`,
    COMPLETED: `The order has been completed.`,
    CANCELLED: `This order has been cancelled.`,
  };

  const customerHeader = `<p>Hello ${customerName},</p>
<p>${customerMessages[status] || "Order update:"}</p>`;

  const merchantHeader = `<p>Hello ${merchantName},</p>
<p>${merchantMessages[status] || "Order update:"}</p>`;

  const statusSection = `
<div style="text-align:center;margin-bottom:10px;">
<img src="${timelineImage}" alt="Order status timeline" style="max-width:100%;height:90px;width:auto;">
</div>`;

  const customerContentHTML = `
${customerHeader}
${statusSection}
<table width="100%" cellpadding="5" cellspacing="0" style="border-collapse: collapse;">
  <thead>
    <tr style="border-bottom:1px solid #ddd;">
      <th>Item</th>
      <th>Name / Variant</th>
      <th style="text-align:center;">Unit Price</th>
      <th style="text-align:center;">Qty</th>
      <th style="text-align:right;">Total</th>
    </tr>
  </thead>
  <tbody>
    ${itemsHTML}
  </tbody>
</table>
${totalsHTML}
<p>We’ll notify you when the status changes.</p>
`;

  const merchantContentHTML = `
${merchantHeader}
${statusSection}
<table width="100%" cellpadding="5" cellspacing="0" style="border-collapse: collapse;">
  <thead>
    <tr style="border-bottom:1px solid #ddd;">
      <th>Item</th>
      <th>Name / Variant</th>
      <th style="text-align:center;">Unit Price</th>
      <th style="text-align:center;">Qty</th>
      <th style="text-align:right;">Total</th>
    </tr>
  </thead>
  <tbody>
    ${itemsHTML}
  </tbody>
</table>
${totalsHTML}
`;

  const customerSubject =
    status === "CANCELLED"
      ? "Your order has been cancelled"
      : `Order ${status}`;
  const merchantSubject =
    status === "CANCELLED"
      ? "An order has been cancelled 🛑"
      : `Order ${status}`;

  if (customerEmail) {
    await transporter.sendMail({
      from: `"X7" <${process.env.SMTP_USER}>`,
      to: customerEmail,
      subject: customerSubject,
      html: generateEmailHTML(customerSubject, customerContentHTML),
    });
  }

  if (merchantEmail) {
    await transporter.sendMail({
      from: `"X7" <${process.env.SMTP_USER}>`,
      to: merchantEmail,
      subject: merchantSubject,
      html: generateEmailHTML(merchantSubject, merchantContentHTML),
    });
  }
};
exports.googleSignInWelcome = async (email, fullName = "") => {
  const greeting = fullName ? `Hello ${fullName}` : "Hello";

  const contentHTML = `
    <p class="x7-text">${greeting},</p>
    <p class="x7-text">
      Welcome to <strong>X-7</strong>! Your account has been created successfully.
    </p>
    <p class="x7-text x7-disclaimer">
      If you did not expect this email, you may safely ignore it.
    </p>
  `;

  const html = generateEmailHTML("Welcome to X-7", contentHTML);

  const mailOptions = {
    from: `"X7" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "Welcome to X-7 🎉",
    html,
  };

  await transporter.sendMail(mailOptions);
};

