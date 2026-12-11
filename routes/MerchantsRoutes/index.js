const express = require("express");
const merchantAuth = require("./auth");
const merchantProfile = require("./profile");
const merchantDashboard = require("./dashboard");
const merchantBankDetail = require("./bankDetails");
const route = express.Router();


route.use("/auth",merchantAuth);
route.use("/profile",merchantProfile);
route.use("/dashboard",merchantDashboard);
route.use("/bank-details",merchantBankDetail);


module.exports = route