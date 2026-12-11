const mongoose = require("mongoose");

/* =========================
   SUB SCHEMAS
========================= */

const IdVerificationSchema = new mongoose.Schema(
  {
    front: { type: String, default: null },
    back: { type: String, default: null },
  },
  { _id: false }
);

/* =========================
   PERMISSION SUB-SCHEMAS
========================= */

const OrdersPermissionSchema = new mongoose.Schema(
  {
    canView: Boolean,
    canCreate: Boolean,
    canEdit: Boolean,
    canDelete: Boolean,
    canUpdateStatus: Boolean,
    canViewDetails: Boolean,
    canExport: Boolean,
  },
  { _id: false }
);

const MenuPermissionSchema = new mongoose.Schema(
  {
    canView: Boolean,
    canCreate: Boolean,
    canEdit: Boolean,
    canDelete: Boolean,
    canManageCategories: Boolean,
    canManageItems: Boolean,
    canManagePromotionalCategories: Boolean,
    canPublish: Boolean,
  },
  { _id: false }
);

const StaffPermissionSchema = new mongoose.Schema(
  {
    canView: Boolean,
    canCreate: Boolean,
    canEdit: Boolean,
    canDelete: Boolean,
    canAssignRoles: Boolean,
    canManagePermissions: Boolean,
    canViewDetails: Boolean,
  },
  { _id: false }
);

const ReportsPermissionSchema = new mongoose.Schema(
  {
    canView: Boolean,
    canExport: Boolean,
    canViewAnalytics: Boolean,
    canViewSales: Boolean,
    canViewOrders: Boolean,
    canViewReviews: Boolean,
    canViewDashboard: Boolean,
  },
  { _id: false }
);

const PaymentsPermissionSchema = new mongoose.Schema(
  {
    canView: Boolean,
    canProcess: Boolean,
    canRefund: Boolean,
    canViewTransactions: Boolean,
    canManageWallet: Boolean,
    canViewPayouts: Boolean,
  },
  { _id: false }
);

const ReviewsPermissionSchema = new mongoose.Schema(
  {
    canView: Boolean,
    canRespond: Boolean,
    canDelete: Boolean,
    canModerate: Boolean,
  },
  { _id: false }
);

const SettingsPermissionSchema = new mongoose.Schema(
  {
    canView: Boolean,
    canEdit: Boolean,
    canManageProfile: Boolean,
    canManageHours: Boolean,
    canManageCategories: Boolean,
    canManageNotifications: Boolean,
    canManageWallet: Boolean,
  },
  { _id: false }
);

const AnalyticsPermissionSchema = new mongoose.Schema(
  {
    canView: Boolean,
    canViewSales: Boolean,
    canViewOrders: Boolean,
    canViewCustomer: Boolean,
    canExport: Boolean,
  },
  { _id: false }
);

const DashboardPermissionSchema = new mongoose.Schema(
  {
    canView: Boolean,
    canViewOverview: Boolean,
    canViewRecentOrders: Boolean,
    canViewMetrics: Boolean,
  },
  { _id: false }
);

/* =========================
   MAIN SCHEMA
========================= */

const businessStaffSchema = new mongoose.Schema({
  /* =========================
     LOGIN & IDENTITY
  ========================== */

  name: { type: String, default: null },
  email: { type: String, default: null },
  phone: { type: String, default: null },

  otp: String,
  otpExpiry: Date,

  isEmailVerified: { type: Boolean, default: false },
  isPhoneVerified: { type: Boolean, default: false },

  /* =========================
     PROFILE & DOCUMENTS
  ========================== */

  profilePic: { type: String, default: null },
  idVerification: IdVerificationSchema,

  /* =========================
     BUSINESS OWNER LINK
  ========================== */

  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Business_Owner",
    required: true,
  },

  /* =========================
     ROLE ASSIGNMENTS
  ========================== */

  roles: [
    {
      role: {
        type: String,
        enum: [
          "REGIONAL_MANAGER",
          "OUTLET_MANAGER",
          "STAFF",
          "ACCOUNTANT",
        ],
        required: true,
      },

      merchantIds: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Merchant",
        },
      ],

      permissions: {
        orders: OrdersPermissionSchema,
        menu: MenuPermissionSchema,
        staff: StaffPermissionSchema,
        reports: ReportsPermissionSchema,
        payments: PaymentsPermissionSchema,
        reviews: ReviewsPermissionSchema,
        settings: SettingsPermissionSchema,
        analytics: AnalyticsPermissionSchema,
        dashboard: DashboardPermissionSchema,
      },
    },
  ],

  /* =========================
     STATUS & AUDIT
  ========================== */

  isActive: { type: Boolean, default: true },
  isDeleted: { type: Boolean, default: false },

  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Business_Staff", businessStaffSchema);
