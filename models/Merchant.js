const mongoose = require("mongoose");

const merchantSchema = new mongoose.Schema({
    OwnerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Business_Owner",
    required: true,
  },


  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
  },

  profilePic: { type: String, required: false },
  business: {
    businessName: { type: String, default: null },
    location: {
      plot_no: String,
      floor: String,
      building_name: String,
      pincode: String,
      complete_address: String,
      coordinates: {
        latitude: { type: Number, default: null },
        longitude: { type: Number, default: null },
      },
    },
    hours: [
      {
        open: String,
        close: String,
        day: String,
      },
    ],
    verification: {
      registrationNumber: String,
      taxIdentificationNumber: String,
      registrationCertificateUrl: String,
      businessDocumentUrl: String,
    },
    branding: {
      storeLogo: String,
      storePic: String,
    },
  },
  ownerVerification: {
    idProofUrl: String,
    selfieUrl: String,
  },

  isDeleted: { type: Boolean, default: false },
  isVerified: { type: Boolean, default: false },
  isDocumentVerified: { type: Boolean, default: false },
  isProfileCompleted: { type: Boolean, default: false },
  isUploaded: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
    required: true,
  },
  rejectedReason: {
    type: String,
    required: function () {
      return this.status === "rejected";
    },
  },
  rating: {
    type: Number,
    default: 2.5,
  },
  delivery_fee: {
    type: String,
    default: "Free",
  },

  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Merchant", merchantSchema);


// const mongoose = require("mongoose");

// const merchantSchema = new mongoose.Schema({
//   ownerName: { type: String, default: null },
//   categoryId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "Category",
//   },
//   email: { type: String, default: null },
//   phone: { type: String, default: null },
//   profilePic: { type: String, required: false },
//   business: {
//     businessName: { type: String, default: null },
//     location: {
//       plot_no: String,
//       floor: String,
//       building_name: String,
//       pincode: String,
//       complete_address: String,
//       coordinates: {
//         latitude: { type: Number, default: null },
//         longitude: { type: Number, default: null },
//       },
//     },
//     hours: [
//       {
//         open: String,
//         close: String,
//         day: String,
//       },
//     ],
//     verification: {
//       registrationNumber: String,
//       taxIdentificationNumber: String,
//       registrationCertificateUrl: String,
//       businessDocumentUrl: String,
//     },
//     branding: {
//       storeLogo: String,
//       storePic: String,
//     },
//   },
//   ownerVerification: {
//     idProofUrl: String,
//     selfieUrl: String,
//   },

//   otp: String,
//   otpExpiry: { type: Date },
//   fcmToken: { type: String, default: null },
//   token: {
//     type: String,
//     default: null,
//   },
//   socialId: { type: String, default: null },
//   signupType: { type: String, default: null },
//   isDeleted: { type: Boolean, default: false },
//   isVerified: { type: Boolean, default: false },
//   isEmailVerified: { type: Boolean, default: false },
//   isPhoneVerified: { type: Boolean, default: false },
//   isDocumentVerified: { type: Boolean, default: false },
//   isProfileCompleted: { type: Boolean, default: false },
//   isUploaded: { type: Boolean, default: false },
//   socketId: { type: String, default: null },
//   status: {
//     type: String,
//     enum: ["pending", "approved", "rejected"],
//     default: "pending",
//     required: true,
//   },
//   rejectedReason: {
//     type: String,
//     required: function () {
//       return this.status === "rejected";
//     },
//   },
//   rating: {
//     type: Number,
//     default: 2.5,
//   },
//   delivery_fee: {
//     type: String,
//     default: "Free",
//   },

//   createdAt: { type: Date, default: Date.now },
// });

// module.exports = mongoose.model("Merchant", merchantSchema);
