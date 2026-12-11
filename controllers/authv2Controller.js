// const bcrypt = require("bcrypt");
// const jwt = require("jsonwebtoken");
// const {
//   generateOTP,
//   sendOTPEmail,
//   sendWelcomeEmail,
//   sendWelcomeWithOTPEmail,
//   sendRoleWelcomeEmail,
//   googleSignInWelcome,
// } = require("../utils/otpService");
// const Admin = require("../models/Admin");
// // const Merchant = require("../models/Merchant");
// const Merchant = require("../models/businessOwner");
// const Customer = require("../models/Customer");
// const Driver = require("../models/Driver");
// const { success, error } = require("../utils/response");
// const { sendOTPSMS } = require("../utils/smsService");
// const Category = require("../models/Category");
// const MerchantDetails = require("../models/Merchant")
// const BusinessStaff = require("../models/businessStaff");


// const models = {
//   admin: Admin,
//   merchant: Merchant,
//   customer: Customer,
//   driver: Driver,
//   businessStaff: BusinessStaff
// };

// const signToken = (id, role) =>
//   jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "1211h" });

// function generateRandomPassword(length = 10) {
//   const chars =
//     "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()";
//   let pwd = "";
//   for (let i = 0; i < length; i++) {
//     pwd += chars.charAt(Math.floor(Math.random() * chars.length));
//   }
//   return pwd;
// }

// // signup
// exports.signupMerchant = (req, res) =>
//   signupUser(Merchant, "Merchant", req, res);
// exports.signupCustomer = (req, res) =>
//   signupUser(Customer, "Customer", req, res);
// exports.signupDriver = (req, res) => signupUser(Driver, "Driver", req, res);

// // signUp By Admin
// exports.signupMerchantByAdmin = (req, res) =>
//   signupUserByAdmin(Merchant, "Merchant", req, res);
// exports.signupCustomerByAdmin = (req, res) =>
//   signupUserByAdmin(Customer, "Customer", req, res);
// exports.signupDriverByAdmin = (req, res) =>
//   signupUserByAdmin(Driver, "Driver", req, res);

// // otp verification
// exports.verifyOTPMerchant = (req, res) =>
//   verifyOTPUser(Merchant, "Merchant", req, res);
// exports.verifyOTPCustomer = (req, res) =>
//   verifyOTPUser(Customer, "Customer", req, res);
// exports.verifyOTPDriver = (req, res) =>
//   verifyOTPUser(Driver, "Driver", req, res);
// exports.verifyOTPAdmin = (req, res) => verifyOTPUser(Admin, "Admin", req, res);

// // login
// exports.loginMerchant = (req, res) => loginUser(Merchant, "Merchant", req, res);
// exports.loginCustomer = (req, res) => loginUser(Customer, "Customer", req, res);
// exports.loginDriver = (req, res) => loginUser(Driver, "Driver", req, res);
// exports.loginBusinessStaff = (req, res) =>
//   loginUser(BusinessStaff, "Business Staff", req, res);

// // Request OTP
// exports.requestOTPMerchant = (req, res) =>
//   requestOTPUser(Merchant, "Merchant", req, res);
// exports.requestOTPCustomer = (req, res) =>
//   requestOTPUser(Customer, "Customer", req, res);
// exports.requestOTPDriver = (req, res) =>
//   requestOTPUser(Driver, "Driver", req, res);
// exports.requestOTPAdmin = (req, res) =>
//   requestOTPUser(Admin, "Admin", req, res);
// exports.requestOTPBusinessStaff = (req, res) =>
//   requestOTPUser(BusinessStaff, "Business Staff", req, res);


// // Mobile OTP routes
// exports.sendMobileOTPMerchant = (req, res) =>
//   sendMobileOTPUser(Merchant, "Merchant", req, res);
// exports.sendMobileOTPCustomer = (req, res) =>
//   sendMobileOTPUser(Customer, "Customer", req, res);
// exports.sendMobileOTPDriver = (req, res) =>
//   sendMobileOTPUser(Driver, "Driver", req, res);
// exports.sendMobileOTPBusinessStaff = (req, res) =>
//   sendMobileOTPUser(BusinessStaff, "Business Staff", req, res);

// exports.verifyMobileOTPMerchant = (req, res) =>
//   verifyMobileOTPUser(Merchant, "Merchant", req, res);
// exports.verifyMobileOTPCustomer = (req, res) =>
//   verifyMobileOTPUser(Customer, "Customer", req, res);
// exports.verifyMobileOTPDriver = (req, res) =>
//   verifyMobileOTPUser(Driver, "Driver", req, res);

// // google signin
// exports.googleSignInMerchant = (req, res) =>
//   googleSignInUser(Merchant, "Merchant", req, res);

// exports.googleSignInCustomer = (req, res) =>
//   googleSignInUser(Customer, "Customer", req, res);

// exports.googleSignInDriver = (req, res) =>
//   googleSignInUser(Driver, "Driver", req, res);

// // Admin signup
// exports.signupAdmin = async (req, res) => {
//   try {
//     const { name, email, phone } = req.body;

//     const emailExists = await Admin.findOne({ email, isDeleted: false });
//     if (emailExists) return error(res, "This email is already registered", 400);

//     const phoneExists = await Admin.findOne({ phone, isDeleted: false });
//     if (phoneExists)
//       return error(res, "This phone number is already registered", 400);

//     const otp = generateOTP();
//     const otpExpiry = Date.now() + 10 * 60 * 1000;

//     const admin = await Admin.create({ name, email, phone, otp, otpExpiry });

//     const greeting = name ? `Hello ${name}` : "Hello";
//     await sendOTPEmail(email, otp, greeting);

//     return success(
//       res,
//       "Admin signup successful. OTP sent to email",
//       admin,
//       201
//     );
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message);
//   }
// };

// // async function signupUser(Model, roleName, req, res) {
// //   try {
// //     const payload = req.body;

// //     if (payload.email) {
// //       const emailExists = await Model.findOne({
// //         email: payload.email,
// //         isDeleted: false,
// //       });
// //       if (emailExists) {
// //         return error(
// //           res,
// //           `This email is already registered as ${roleName}`,
// //           400
// //         );
// //       }
// //     }

// //     if (payload.phone) {
// //       const phoneExists = await Model.findOne({
// //         phone: payload.phone,
// //         isDeleted: false,
// //       });
// //       if (phoneExists) {
// //         return error(
// //           res,
// //           `This phone number is already registered as ${roleName}`,
// //           400
// //         );
// //       }
// //     }

// //     const otp = "123456";
// //     const otpExpiry = Date.now() + 10 * 60 * 1000;

// //     payload.otp = otp;
// //     payload.otpExpiry = otpExpiry;

// //     const user = await Model.create({ ...payload, status: "pending" });

// //     // Generate token for newly signed up user
// //     const token = signToken(user._id, roleName);
// //     user.token = token;

// //     // Save token to DB
// //     await user.save();

// //     let fullName = "";
// //     if (roleName === "Merchant" && payload.ownerName) {
// //       fullName = payload.ownerName;
// //     } else if (payload.firstName && payload.lastName) {
// //       fullName = `${payload.firstName} ${payload.lastName}`;
// //     } else if (payload.firstName) {
// //       fullName = payload.firstName;
// //     }
// //     const greeting = fullName ? `Hello ${fullName}` : "Hello";

// //     if (payload.email) {
// //       await sendWelcomeWithOTPEmail(payload.email, otp, greeting);
// //     } else if (payload.phone) {
// //       // await sendOTPSMS(otp, payload.phone);
// //     }

// //     const responseUser = user.toObject();
// //     responseUser.email = responseUser.email || null;
// //     responseUser.phone = responseUser.phone || null;

// //     return success(
// //       res,
// //       `${roleName} signup successful. OTP sent, Please verify it.`,
// //       {
// //         token,
// //         user: responseUser,
// //       },
// //       201
// //     );
// //   } catch (err) {
// //     console.error(err);
// //     return error(res, err.message || "Something went wrong");
// //   }
// // }

// async function signupUser(Model, roleName, req, res) {
//   try {
//     const payload = req.body;

//     if (payload.email) {
//       const emailExists = await Model.findOne({
//         email: payload.email,
//         isDeleted: false,
//       });
//       if (emailExists) {
//         return error(
//           res,
//           `This email is already registered as ${roleName}`,
//           400
//         );
//       }
//     }

//     if (payload.phone) {
//       const phoneExists = await Model.findOne({
//         phone: payload.phone,
//         isDeleted: false,
//       });
//       if (phoneExists) {
//         return error(
//           res,
//           `This phone number is already registered as ${roleName}`,
//           400
//         );
//       }
//     }

//     const otp = "123456";
//     const otpExpiry = Date.now() + 10 * 60 * 1000;

//     payload.otp = otp;
//     payload.otpExpiry = otpExpiry;

//     const user = await Model.create({ ...payload, status: "pending" });



//     // Generate token for newly signed up user
//     const token = signToken(user._id, roleName);
//     user.token = token;

//     // Save token to DB
//     await user.save();

//     let fullName = "";
//     if (roleName === "Merchant" && payload.ownerName) {
//       fullName = payload.ownerName;
//     } else if (payload.firstName && payload.lastName) {
//       fullName = `${payload.firstName} ${payload.lastName}`;
//     } else if (payload.firstName) {
//       fullName = payload.firstName;
//     }
//     const greeting = fullName ? `Hello ${fullName}` : "Hello";

//     // if (payload.email) {
//     //   await sendWelcomeWithOTPEmail(payload.email, otp, greeting);
//     // } else if (payload.phone) {
//     //   await sendOTPSMS(otp, payload.phone);
//     // }


//     // if (payload.phone) {
//     //   await sendOTPSMS(otp, payload.phone);
//     // }

//     const responseUser = user.toObject();
//     responseUser.email = responseUser.email || null;
//     responseUser.phone = responseUser.phone || null;

//     delete responseUser.otp;
//     delete responseUser.otpExpiry;
//     delete responseUser.socketId

//     return success(
//       res,
//       `${roleName} signup successful. OTP sent, Please verify it.`,
//       {
//         token,
//         user: responseUser,
//       },
//       201
//     );
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message || "Something went wrong");
//   }
// }



// async function signupUserByAdmin(Model, roleName, req, res) {
//   try {
//     const payload = req.body;
//     const { email, phone } = payload;

//     if (email) {
//       const emailExists = await Model.findOne({ email, isDeleted: false });
//       if (emailExists)
//         return error(
//           res,
//           `This email is already registered as ${roleName}`,
//           400
//         );
//     }

//     if (phone) {
//       const phoneExists = await Model.findOne({ phone, isDeleted: false });
//       if (phoneExists)
//         return error(
//           res,
//           `This phone number is already registered as ${roleName}`,
//           400
//         );
//     }
//     const otp = generateOTP();
//     payload.otp = otp;
//     const user = await Model.create({
//       ...payload,
//       // isVerified: true,
//       status: "pending",
//     });

//     let fullName = "";
//     if (roleName === "Merchant" && payload.ownerName) {
//       fullName = payload.ownerName;
//     } else if (payload.firstName && payload.lastName) {
//       fullName = `${payload.firstName} ${payload.lastName}`;
//     } else if (payload.firstName) {
//       fullName = payload.firstName;
//     }
//     if (email) {
//       await sendRoleWelcomeEmail(email, fullName || "User", roleName, otp);
//     }
//     return success(res, `${roleName} created successfully by Admin`, user, 201);
//   } catch (err) {
//     console.error("Signup by Admin error:", err);
//     return error(res, err.message);
//   }
// }

// async function verifyOTPUser(Model, roleName, req, res) {
//   try {
//     const { email, otp } = req.body;
//     if (!email || !otp) return error(res, "Email and OTP are required", 400);

//     const user = await Model.findOne({ email, isDeleted: false });
//     if (!user) return error(res, `${roleName} not found`, 404);

//     // OTP expiration check
//     if (user.otpExpiry && user.otpExpiry < Date.now()) {
//       return error(res, "OTP expired", 200);
//     }

//     if (user.otp !== otp) return error(res, "Invalid OTP", 200);

//     if (roleName === "Admin") {
//       user.otp = undefined;
//       user.otpExpiry = undefined;
//       const plainPassword = generateRandomPassword();
//       user.password = await bcrypt.hash(plainPassword, 10);
//       await user.save();

//       const fullName = user.name || "";
//       await sendWelcomeEmail(email, fullName, plainPassword);

//       return success(res, "Admin OTP verified. Password sent to email");
//     }

//     user.otp = undefined;
//     user.otpExpiry = undefined;
//     user.isVerified = true;
//     user.isEmailVerified = true;
//     await user.save();

//     return success(res, `${roleName} OTP verified successfully.`);
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message);
//   }
// }

// exports.adminLogin = async (req, res) => {
//   try {
//     const { email, password } = req.body;
//     if (!email || !password)
//       return error(res, "Email and password are required", 400);

//     const Model = models["admin"];
//     const user = await Model.findOne({ email });
//     if (!user) return error(res, "Admin not found", 404);

//     const isMatch = await bcrypt.compare(password, user.password || "");
//     if (!isMatch) return error(res, "Invalid credentials", 401);

//     const token = signToken(user._id, "admin");
//     return success(res, "Admin login successful", { token, user });
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message);
//   }
// };

// // async function loginUser(Model, roleName, req, res) {
// //   try {
// //     const { email, phone, otp } = req.body;
// //     if (!otp || (!email && !phone)) {
// //       return error(res, "Provide OTP and either email or phone", 400);
// //     }

// //     const query = { isDeleted: false };
// //     if (email) query.email = email;
// //     if (phone) query.phone = phone;

// //     const user = await Model.findOne(query);
// //     if (!user) return error(res, `${roleName} not found`, 404);

// //     if (user.status === "rejected") {
// //       const reason = user.rejectedReason
// //         ? `Reason: ${user.rejectedReason}`
// //         : "";

// //       return error(
// //         res,
// //         `Your account has been rejected by the admin. ${reason}`.trim(),
// //         403
// //       );
// //     }

// //     // OTP expiry check
// //     if (user.otpExpiry && user.otpExpiry < Date.now()) {
// //       return error(res, "OTP expired", 401);
// //     }

// //     // OTP match check
// //     if (!user.otp || user.otp !== otp) {
// //       return error(res, "Invalid OTP", 401);
// //     }

// //     user.isVerified = true;

// //     if (email) user.isEmailVerified = true;
// //     if (phone) user.isPhoneVerified = true;

// //     user.otp = undefined;
// //     user.otpExpiry = undefined;

// //     const token = signToken(user._id, roleName);

// //     // 🔹 Save token in DB
// //     user.token = token;

// //     await user.save();

// //     const responseUser = user.toObject();
// //     responseUser.email = responseUser.email || null;
// //     responseUser.phone = responseUser.phone || null;
// //     delete responseUser.otp;
// //     delete responseUser.otpExpiry;
// //     delete responseUser.socketId

// //     return success(res, `${roleName} login successful`, {
// //       token,
// //       user: responseUser,
// //     });
// //   } catch (err) {
// //     console.error(err);
// //     return error(res, err.message);
// //   }
// // }

// async function loginUser(Model, roleName, req, res) {
//   try {
//     const { email, phone, otp } = req.body;
//     if (!otp || (!email && !phone)) {
//       return error(res, "Provide OTP and either email or phone", 400);
//     }

//     const query = { isDeleted: false };
//     if (email) query.email = email.toLowerCase();
//     if (phone) query.phone = phone;

//     const user = await Model.findOne(query);
//     if (!user) return error(res, `${roleName} not found`, 404);

//     // Check if account is rejected
//     if (user.status === "rejected") {
//       const reason = user.rejectedReason
//         ? `Reason: ${user.rejectedReason}`
//         : "";
//       return error(
//         res,
//         `Your account has been rejected by the admin. ${reason}`.trim(),
//         403
//       );
//     }

//     // OTP expiry check
//     if (!user.otp || !user.otpExpiry || user.otpExpiry < Date.now()) {
//       return error(res, "OTP expired or not generated", 401);
//     }

//     // OTP match check
//     if (user.otp !== otp) {
//       return error(res, "Invalid OTP", 401);
//     }

//     // Mark user as verified
//     user.isVerified = true;
//     if (email) user.isEmailVerified = true;
//     if (phone) user.isPhoneVerified = true;

//     // Clear OTP fields
//     user.otp = undefined;
//     user.otpExpiry = undefined;

//     // Generate auth token
//     const token = signToken(user._id, roleName);

//     // Save token in DB
//     user.token = token;
//     await user.save();

//     const responseUser = user.toObject();
//     responseUser.email = responseUser.email || null;
//     responseUser.phone = responseUser.phone || null;
//     delete responseUser.otp;
//     delete responseUser.otpExpiry;
//     delete responseUser.socketId;

//     return success(res, `${roleName} login successful`, {
//       token,
//       user: responseUser,
//     });
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message, 500);
//   }
// }

// //  email otp
// async function requestOTPUser(Model, roleName, req, res) {
//   try {
//     const { email } = req.body;

//     if (!email) return error(res, "Email is required", 400);

//     const user = await Model.findOne({ email: email.toLowerCase(), isDeleted: false });
//     if (!user) return error(res, `${roleName} not found`, 404);

//     // Generate OTP and expiry
//     const otp = generateOTP();
//     const otpExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes

//     user.otp = otp;
//     user.otpExpiry = otpExpiry;
//     await user.save();

//     // Build greeting name
//     let fullName = "";
//     if (roleName === "Merchant" && user.ownerName) {
//       fullName = user.ownerName;
//     } else if (roleName === "Business Staff" && user.name) {
//       fullName = user.name;
//     } else if (user.firstName && user.lastName) {
//       fullName = `${user.firstName} ${user.lastName}`;
//     } else if (user.firstName) {
//       fullName = user.firstName;
//     } else if (roleName === "Admin" && user.name) {
//       fullName = user.name;
//     }

//     const greeting = fullName ? `Hello ${fullName}` : "Hello";

//     await sendOTPEmail(email, otp, greeting);

//     return success(res, `OTP sent to ${roleName} email`);
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message, 500);
//   }
// }

// // reset password
// exports.resetPassword = async (req, res) => {
//   try {
//     const { email, oldPassword, newPassword } = req.body;
//     if (!email || !oldPassword || !newPassword)
//       return error(res, "email, oldPassword and newPassword are required", 400);

//     const Model = models["admin".toLowerCase()];
//     if (!Model) return error(res, "Invalid role", 400);

//     const user = await Model.findOne({ email });
//     if (!user) return error(res, "User not found", 404);

//     const isMatch = await bcrypt.compare(oldPassword, user.password || "");
//     if (!isMatch) return error(res, "Old password is incorrect", 401);

//     const isSamePassword = await bcrypt.compare(
//       newPassword,
//       user.password || ""
//     );
//     if (isSamePassword)
//       return error(
//         res,
//         "New password cannot be the same as the old password",
//         400
//       );

//     user.password = await bcrypt.hash(newPassword, 10);
//     await user.save();

//     return success(res, "Password reset successfully");
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message);
//   }
// };

// exports.updateFcmToken = async (req, res) => {
//   try {
//     const { id, role, fcmToken } = req.body;
//     if (!id || !role || !fcmToken)
//       return error(res, "id, role, and fcmToken are required", 400);

//     const Model = models[role.toLowerCase()];
//     if (!Model) return error(res, "Invalid role", 400);

//     const user = await Model.findByIdAndUpdate(id, { fcmToken }, { new: true });
//     if (!user) return error(res, "User not found", 404);

//     return success(res, "FCM token updated successfully", user);
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message);
//   }
// };

// // 📱 Send OTP to mobile
// async function sendMobileOTPUser(Model, roleName, req, res) {
//   try {
//     const { phone } = req.body;
//     if (!phone) return error(res, "Phone number is required", 400);

//     const user = await Model.findOne({ phone, isDeleted: false });
//     if (!user) return error(res, `${roleName} not found`, 404);

//     const otp = "123456";
//     // const otp = Math.floor(100000 + Math.random() * 900000).toString();

//     // await sendOTPSMS(otp, phone);

//     const otpExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes
//     user.otp = otp;
//     user.otpExpiry = otpExpiry;

//     await user.save();

//     return success(res, `OTP sent to ${roleName} mobile number`);
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message || "Something went wrong", 500);
//   }
// }

// // ✅ Verify mobile OTP
// async function verifyMobileOTPUser(Model, roleName, req, res) {
//   try {
//     const { phone, otp } = req.body;
//     if (!phone || !otp)
//       return error(res, "Phone number and OTP are required", 400);

//     const user = await Model.findOne({ phone, isDeleted: false });
//     if (!user) return error(res, `${roleName} not found`, 404);

//     // if (user.otpExpiry && user.otpExpiry < Date.now()) {
//     //   return error(res, "OTP expired", 401);
//     // }

//     // if (user.otp !== otp) return error(res, "Invalid OTP", 401);
//     if (Number(otp) !== 123456) {
//       return error(res, "Invalid OTP", 401);
//     }
//     user.isVerified = true;
//     user.isPhoneVerified = true;
//     user.otp = undefined;
//     user.otpExpiry = undefined;
//     await user.save();

//     const token = signToken(user._id, roleName.toLowerCase());
//     user.isVerified = true;
//     user.isPhoneVerified = true;
//     user.otp = undefined;
//     user.otpExpiry = undefined;
//     user.token = token;
//     await user.save();
//     if (roleName === "Merchant") {
//       const categoryId = user.categoryId;
//       const categoryDetails = await Category.findOne({ _id: categoryId });
//       const userObj = user.toObject();
//       userObj.categoryName = categoryDetails?.name || null;
//       return success(res, `${roleName} mobile OTP verified successfully11`, {
//         token,
//         user: userObj,
//       });

//     }

//     return success(res, `${roleName} mobile OTP verified successfully`, {
//       token,
//       user,
//     });
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message);
//   }
// }

// async function googleSignInUser(Model, roleName, req, res) {
//   try {
//     const payload = req.body;

//     if (!payload.email || !payload.socialId) {
//       return error(res, "email and socialId are required", 400);
//     }

//     // --- BUILD FULL NAME ---
//     let fullName = "";
//     if (roleName === "Merchant" && payload.ownerName) {
//       fullName = payload.ownerName;
//     } else if (payload.firstName && payload.lastName) {
//       fullName = `${payload.firstName} ${payload.lastName}`;
//     } else if (payload.firstName) {
//       fullName = payload.firstName;
//     }

//     let user = await Model.findOne({ email: payload.email, isDeleted: false });

//     // 👉 EXISTING USER = LOGIN
//     if (user) {
//       const token = signToken(user._id, roleName.toLowerCase());

//       const responseUser = user.toObject();
//       responseUser.phone = user.phone ? user.phone : null; // <-- FIXED

//       delete responseUser.otp;
//       delete responseUser.otpExpiry;
//       delete responseUser.socketId

//       return success(res, `${roleName} Google login successful`, {
//         token,
//         user: responseUser,
//       });
//     }

//     // 👉 NEW USER = SIGNUP
//     const newUserData = {
//       ...payload,
//       signupType: "google",
//       // isVerified: true,
//       isEmailVerified: true,
//       otp: undefined,
//       otpExpiry: undefined,
//     };

//     user = await Model.create(newUserData);

//     // --- SEND WELCOME EMAIL ---
//     await googleSignInWelcome(payload.email, fullName);

//     const token = signToken(user._id, roleName.toLowerCase());

//     const responseUser = user.toObject();
//     responseUser.phone = user.phone ? user.phone : null; // <-- FIXED

//     return success(res, `${roleName} Google signup successful`, {
//       token,
//       user: responseUser,
//     });
//   } catch (err) {
//     console.error("Google Sign-In Error:", err);
//     return error(res, err.message);
//   }
// }
