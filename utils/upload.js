const multer = require("multer");
const path = require("path");
const { v2: cloudinary } = require("cloudinary");
const streamifier = require("streamifier");
const { success } = require("./response");
const { error } = require("console");
require("dotenv").config();

// Cloudinary config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Multer setup
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|pdf|mp4|mov|avi|mkv|jfif/;
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.test(ext)) cb(null, true);
    else cb(new Error("Unsupported file type"), false);
  },
});

// Upload to Cloudinary helper
const uploadToCloudinary = (buffer, folder = "uploads") => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder }, (err, res) => {
      if (res) resolve(res);
      else reject(err);
    });
    streamifier.createReadStream(buffer).pipe(stream);
  });
};

// Single file controller
const single = async (req, res) => {
  try {
    if (!req.file) return error(res, "No file uploaded", 400);

    const result = await uploadToCloudinary(req.file.buffer);

    return success(res, "File uploaded successfully", {
      url: result.secure_url,
      public_id: result.public_id,
      resource_type: result.resource_type,
    });
  } catch (err) {
    return error(res, "Upload failed", 500, err.message);
  }
};

// Multiple files controller
const multiple = async (req, res) => {
  try {
    if (!req.files?.length)
      return res.status(400).json({ message: "No files uploaded" });
    const results = await Promise.all(
      req.files.map((file) => uploadToCloudinary(file.buffer))
    );
    res.json({
      message: "Files uploaded successfully",
      files: results.map((r) => ({
        url: r.secure_url,
        public_id: r.public_id,
        resource_type: r.resource_type,
      })),
    });
  } catch (err) {
    res.status(500).json({ message: "Upload failed", error: err.message });
  }
};

module.exports = { upload, single, multiple };
