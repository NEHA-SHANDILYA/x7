exports.generateEmailHTML = (subject, contentHTML) => {
  const year = new Date().getFullYear();

  const css = `
    .x7-text {
      font-size: 14px;
      color: #000000;
      line-height: 1.5;
    }
    .x7-heading {
      color: #333333;
      margin-top: 0;
      font-size: 22px;
      font-weight: bold;
      text-align: center;
    }
    .x7-button {
      display: inline-block;
      padding: 10px 20px;
      border-radius: 5px;
      background: linear-gradient(90deg, #E8227A, #B011B6);
      background-color: #E8227A; 
      color: #ffffff !important;
      font-size: 16px;
      font-weight: bold;
      text-decoration: none;
    }
    .x7-otp-wrapper {
      text-align: center;
      margin: 30px 0;
    }
    .x7-otp {
      font-size: 32px;
      font-weight: bold;
      letter-spacing: 5px;
      display: inline-block;
      padding: 10px 20px;
      border-radius: 5px;
      color: #ffffff !important;
      background: linear-gradient(90deg, #E8227A, #B011B6);
      background-color: #E8227A; 
    }
    .x7-disclaimer {
      font-size: 12px;
      color: #888888;
      text-align: center;
    }
  `;

  return `
  <!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <style>
        ${css}
        body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        img { border: 0; -ms-interpolation-mode: bicubic; }
        a { color: inherit; }
      </style>
    </head>
    <body style="font-family: Arial, sans-serif; background:#FDFDFD; margin:0; padding:20px;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="border:1px solid #eaeaea;border-radius:8px;overflow:hidden;background:#FFFFFF;">
              <!-- header -->
              <tr>
                <td style="background: linear-gradient(90deg, #E8227A, #B011B6); padding:20px; text-align:center;">
                  <img src="https://res.cloudinary.com/dwomiskwz/image/upload/v1758522182/ChatGPT_Image_Sep_16__2025__01_40_45_PM_gha0ik.png" alt="Company Logo" style="max-width:150px; height:70px; display:block; margin:0 auto;" />
                </td>
              </tr>

              <!-- body -->
              <tr>
                <td style="padding:20px; color:#333;">
                  <h2 class="x7-heading">${subject}</h2>
                  ${contentHTML}
                </td>
              </tr>

              <!-- footer -->
              <tr>
                <td style="text-align:center; font-size:12px; color:#999; padding:15px; background:#FEFEFE;">
                  &copy; ${year} X7. All rights reserved.
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>
  `;
};
