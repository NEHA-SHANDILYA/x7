const mongoose = require("mongoose");

const IdVerificationSchema = new mongoose.Schema(
  {
    front: { type: String, default: null },
    back: { type: String, default: null },
  },
  { _id: false }
);

const DrivingLicenseSchema = new mongoose.Schema(
  {
    front: { type: String, default: null },
    back: { type: String, default: null },
  },
  { _id: false }
);

const VehicleDetailsSchema = new mongoose.Schema(
  {
    type: { type: String, default: null },
    brand: { type: String, default: null },
    modelName: { type: String, default: null },
    yearOfManufacture: { type: Number, default: null },
    registrationNumber: { type: String, default: null },
    registrationCertificate: { type: String, default: null },
    insuranceCertificate: { type: String, default: null },
  },
  { _id: false }
);

const PoliceClearanceSchema = new mongoose.Schema(
  {
    certificate: { type: String, default: null },
  },
  { _id: false }
);

const DocumentsSchema = new mongoose.Schema(
  {
    idVerification: { type: IdVerificationSchema, default: null },
    drivingLicense: { type: DrivingLicenseSchema, default: null },
    vehicleDetails: { type: VehicleDetailsSchema, default: null },
    // policeClearance: { type: PoliceClearanceSchema, default: null },
    profilePic: { type: String, default: null },
  },
  { _id: false }
);

const driverSchema = new mongoose.Schema({
  firstName: { type: String, default: null },
  lastName: { type: String, default: null },
  email: { type: String, default: null },
  profilePic: { type: String, required: false },
  phone: { type: String, default: null },
  address_line1: { type: String, default: null },
  address_line2: { type: String, default: null },
  city: { type: String, default: null },
  state: { type: String, default: null },
  country: { type: String, default: null },
  zipCode: { type: String, default: null },
  rating: {
    type: Number,
    default: 2.5,
  },
  dob: { type: Date, default: null },
  gender: { type: String, default: null },
  status: { type: String, default: "active" },
  isDocumentVerified: { type: Boolean, default: false },
  isVerified: { type: Boolean, default: false },
  location: {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
    },
    coordinates: {
      type: [Number], // [lng, lat]
      default: undefined,
      index: "2dsphere",
    },
  },
  isOnline: { type: Boolean, default: false },
  isOnOrder: { type: Boolean, default: false },
  socketId: { type: String, default: null },
  otp: String,
  otpExpiry: { type: Date },
  // password: { type: String, select: null },
  token: {
    type: String,
    default: null,
  },
  fcmToken: { type: String, default: null },
  socialId: { type: String, default: null },
  signupType: { type: String, default: null },
  isEmailVerified: { type: Boolean, default: false },
  isPhoneVerified: { type: Boolean, default: false },
  isUploaded: { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false },
  documents: { type: DocumentsSchema, required: false },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Driver", driverSchema);
