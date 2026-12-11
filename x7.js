const express = require("express");
const morgan = require("morgan");
const cors = require("cors");
const http = require("http");
require("dotenv").config();

const { connectDB } = require("./config/db");
const allRoutes = require("./routes/allRoutes");

const x7 = express();

/* ---------------- MIDDLEWARE ---------------- */
x7.use(cors({ origin: "*" }));
x7.use(express.json());
x7.use(express.urlencoded({ extended: true }));
x7.use(morgan("dev"));

/* ---------------- DB ---------------- */
connectDB();

/* ---------------- ROUTES ---------------- */
x7.use("/api/v1", allRoutes);

/* ---------------- ERROR HANDLING ---------------- */
x7.use(require("./middleware/errorHandler"));

x7.use((req, res) => {
  return res.status(404).json({ success: false, message: "Not Found" });
});

/* ---------------- HTTP SERVER ---------------- */
const server = http.createServer(x7);

/* ---------------- SOCKET.IO ---------------- */
const { init } = require("./sockets/socket");

const io = init(server);

// REGISTER SOCKET NAMESPACES
require("./sockets")(io);

/* ---------------- START SERVER ---------------- */
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server + Socket running on port ${PORT}`);
});


