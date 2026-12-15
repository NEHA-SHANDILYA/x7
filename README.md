# X7: Multi-Vertical On-Demand Delivery Backend

X7 is the backend for an on-demand delivery platform that covers **restaurants, groceries and pharmacies**. It serves four apps from one Node.js service: a **customer** app (browse nearby stores, cart, order, live tracking, chat with the rider), a **driver** app (receive nearby job requests, accept, pick up, deliver with an OTP handshake), a **merchant/business** app (store profiles, menus and stock, staff, bank details, sales dashboard), and an **admin** panel (onboarding and approval, delivery-fee slabs, catalog management). The REST API runs on Express 5 and MongoDB. A Socket.IO layer with separate namespaces carries real-time dispatch, the delivery lifecycle, live driver location with ETA, and in-order chat.

---

## Features

**Accounts and onboarding**
- Four principal types: Admin, Business Owner (merchant account), Customer, Driver, plus **Business Staff** with scoped roles (`REGIONAL_MANAGER`, `OUTLET_MANAGER`, `STAFF`, `ACCOUNTANT`) tied to specific stores.
- Passwordless login with a **one-time password by email** (Nodemailer, branded HTML templates) or **by mobile** (Twilio SMS wrapper in `utils/smsService.js`). Login with a Google profile is also supported. Admins log in with a password that is generated when their account is verified and sent by email.
- Admins can create merchants, customers and drivers directly. The system then sends a role-specific welcome email with an OTP.
- Merchant and driver onboarding: document uploads (ID, licence, vehicle and registration for drivers; business registration, tax ID, branding and owner ID for merchants) and an approval status of `pending`, `approved` or `rejected` with a rejection reason.

**Merchants and catalog**
- One business owner can run **multiple stores**. Each store has its location and coordinates, opening hours per day, verification documents and branding.
- Three item types, each with its own schema:
  - `RestaurantItem`: variants, add-ons, veg/non-veg, food type, preparation time
  - `GroceryItem`: brand, quantity, pieces, expiry
  - `PharmacyItem`: stock quantity
- Categories, food types, catalogs, promotional catalogs and inventory.
- Merchant bank details with a single "primary" payout account per store.
- Merchant dashboard: overview counters, sales trends, recent orders, order search with a date range, and review analytics.

**Discovery and ordering**
- **Location-aware store discovery** inside MongoDB aggregation pipelines. The pipeline computes great-circle distance, keeps stores within a 10 km radius, sorts by distance, and estimates delivery time from a fixed prep time plus travel time.
- Filters for rating, new stores, maximum delivery time and promotions. Also: food-type search, restaurants by food type, and a restaurant menu that includes distance.
- Cart limited to **one merchant at a time**. Adding an item from a different store returns `409 Conflict`.
- **Multi-merchant order model**: a root order (customer, order type, payment and driver info) holds one sub-order per merchant. Each sub-order has its own items, fees, tip, tax, totals and status timeline.
- **The server calculates prices** at checkout from the catalog: base price or variant price, plus add-ons, times quantity. Prices from the client are not used.
- Order-confirmation emails to the customer and the business owner, with an itemised receipt and timeline image.
- Delivery-fee **slabs by distance range** (delivery fee, service fee, tax, currency), used to calculate driver trip pay.

**Real-time delivery (Socket.IO)**
- **Dispatch**: when a delivery order is created, the server sends `order:new_request` to every online driver who is not already on a job. Each request includes the pickup distance, drop distance and ETA.
- **Driver lifecycle** over sockets: accept → at restaurant → picked up → reached drop → delivery OTP verified → delivered. Every step is added to the order timeline and pushed to the customer.
- **Proof of delivery**: a 4-digit delivery OTP is created when the driver reaches the drop point. It is stored as a SHA-256 hash, expires after 30 minutes, and is sent to the customer's socket room.
- **Live tracking**: the driver's location updates are saved as GeoJSON (`2dsphere` index) and forwarded to the customer with a Haversine-based distance and ETA.
- **Driver/customer chat** for each order: one room per order, messages saved to MongoDB, typing indicators, read receipts, and a REST endpoint for history.
- Reconnection support: `driver:sync` and `customer:sync` rebuild the current state of an active order after a reconnect.

**Other**
- Reviews of drivers and merchants, with averages recalculated for the item, order, merchant and driver.
- Wallet and payment-record APIs.
- Media upload to **Cloudinary**: Multer keeps the file in memory and it is streamed to Cloudinary without being written to disk. Single and multi-file uploads, 20 MB limit, extension allow-list.
- Shared pagination service that works with both `find()` queries and aggregation pipelines (`$facet` for total count and page data).

---

## Tech stack

| Layer | Choice |
|---|---|
| Runtime / framework | Node.js, **Express 5** |
| Database | **MongoDB** with **Mongoose 8** (aggregation pipelines, `$lookup`, `$facet`, GeoJSON `2dsphere`) |
| Real-time | **Socket.IO 4**, with separate namespaces per app |
| Auth | JWT (`jsonwebtoken`), bcrypt (admin passwords), OTP over email/SMS |
| Email / SMS | Nodemailer (Gmail SMTP), Twilio |
| Media | Cloudinary, Multer (memory storage), streamifier |
| Utilities | crypto-js (OTP hashing), luxon, geolib, morgan, cors, dotenv |
| Dev | nodemon |

---

## Architecture

```
x7.js                  # App entry: Express setup, routes at /api/v1, HTTP server + Socket.IO
config/db.js           # Mongoose connection
routes/                # One router per resource; allRoutes.js mounts everything
  MerchantsRoutes/     #   merchant auth, store profile, dashboard, bank details
  Customers/           #   customer address routes
controllers/           # Request handlers (business logic)
  Merchants/           #   merchant profile, dashboard, bank details, food types
middleware/            # JWT auth + role guard, pagination, error handler
models/                # Mongoose schemas (Order, Merchant, Item types, Driver, ...)
services/              # Pagination (find + aggregation)
sockets/               # Socket.IO namespaces: customers, drivers, merchants, chat
utils/                 # OTP + email templates, SMS, Cloudinary upload, distance/ETA,
                       # fee lookup, socket payload builders
```

### Request and event flow

```mermaid
flowchart LR
  subgraph Clients
    CA[Customer app]
    DA[Driver app]
    MA[Merchant app]
    AP[Admin panel]
  end

  CA & MA & AP -->|REST /api/v1 + Bearer JWT| R[Express routers]
  R --> MW[auth middleware<br/>verify JWT, load user by role]
  MW --> C[Controllers]
  C --> DB[(MongoDB)]
  C --> EXT[Cloudinary / SMTP / Twilio]

  CA <-->|/customers ns| IO[Socket.IO server]
  DA <-->|/drivers ns| IO
  MA <-->|/merchants ns| IO
  CA & DA <-->|/chat ns| IO
  IO --> DB
  C -->|getIO: order:new_request| IO
```

**Order lifecycle (happy path)**

1. Customer `POST /api/v1/order` → prices recalculated from the catalog → order saved with status `pending` → emails sent → `order:new_request` sent to available drivers.
2. Driver emits `order:accept` → order assigned, sub-orders set to `confirmed` → customer receives `order:update`.
3. Driver emits `driver:atRestaurant` → `driver:pickup` → `driver:reachedDrop` (delivery OTP generated and sent to the customer).
4. The customer reads the OTP to the driver → driver emits `order:verifyDeliveryOtp` → order set to `delivered`, driver released, trip pay calculated from the fee slab → customer receives `order:delivered`.

---

## Key API endpoints

All routes are prefixed with `/api/v1`. Unless marked otherwise, routes need `Authorization: Bearer <JWT>`.

### Auth and accounts
| Method | Path | Purpose |
|---|---|---|
| POST | `/customers/signup`, `/drivers/signup` | Register a customer or driver |
| POST | `/customers/requestOtp`, `/drivers/requestOtp` | Email OTP |
| POST | `/customers/mobile-otp`, `/drivers/mobile-otp` | Mobile OTP |
| POST | `/customers/login`, `/drivers/login` | Log in with email or phone plus OTP → JWT |
| POST | `/customers/verifyMobileOTP`, `/drivers/verifyMobileOTP` | Verify mobile OTP → JWT |
| POST | `/customers/googleSignIn`, `/drivers/googleSignIn` | Google sign-in or sign-up |
| POST | `/merchants/auth/signup` · `/requestOTP` · `/login` · `/mobile-otp` · `/verifyMobileOTP` | Business owner / staff auth (`role: owner \| staff`) |
| POST | `/admins/signup` · `/verify-otp` · `/login` · `/resetPassword` | Admin auth |
| POST | `/{customers\|drivers\|merchants/auth}/create/user` | Admin creates a user (admin only) |
| PUT | `/auth/updateFcmToken` | Register a push token |

### Users
| Method | Path | Purpose |
|---|---|---|
| GET/PUT/DELETE | `/customers`, `/customers/:id` | Customer profile management |
| CRUD | `/customers/address` | Customer delivery addresses |
| GET | `/drivers`, `/drivers/get`, `/drivers/getAllPendings`, `/drivers/:id` | Verified drivers, all drivers, pending approvals |
| PUT | `/drivers/:id` | Driver profile and documents |
| CRUD | `/business-staff` | Business staff with role/store assignments |
| GET/PUT/DELETE | `/admins`, `/admins/:id` | Admin management |

### Merchants
| Method | Path | Purpose |
|---|---|---|
| POST | `/merchants/profile` | Create a store under an owner |
| POST | `/merchants/profile/admin` | Admin creates owner and store together |
| GET | `/merchants/profile`, `/:id`, `/getAllPendings`, `/status`, `/search` | List, view, approval queue, search |
| PUT | `/merchants/profile/:id`, `/merchants/profile/businessOwner/:id` | Update store / owner |
| CRUD | `/merchants/bank-details` (+ `/primary/:id`) | Payout accounts |
| GET | `/merchants/dashboard/overview` · `/sales-trends` · `/recent-orders` · `/orderData` · `/reviewData` | Merchant dashboard |

### Catalog and discovery
| Method | Path | Purpose |
|---|---|---|
| CRUD | `/category`, `/food-type`, `/catalog`, `/promotionalCatalog`, `/inventory` | Catalog structure |
| CRUD | `/items` (`?itemType=restaurant\|grocery\|pharmacy`) | Items of each type |
| GET | `/filter/location` | Stores near a lat/lng (≤ 10 km, sorted by distance) |
| GET | `/filter/getFilterRestaurants` | Filters: rating, new, delivery time, promotions |
| GET | `/filter/searchFoodType`, `/filter/foodType`, `/filter/getItemsByRestuarant` | Search and menus |
| POST | `/filter/getRestaurantsByFoodTypeIds` | Restaurants serving the selected food types |

### Cart, orders and payments
| Method | Path | Purpose |
|---|---|---|
| CRUD | `/cart`, `DELETE /cart/deleteAll/:customerId` | Single-merchant cart |
| POST | `/order` | Place an order (multi-merchant, server-side pricing, triggers dispatch) |
| GET | `/order`, `/order/:id` | List (filters: customer, merchant, status, item type) and detail |
| PUT | `/order/:orderId` | Update sub-order status, items or fees |
| DELETE | `/order` | Soft-delete orders |
| CRUD | `/payment`, `/wallet`, `/fee`, `/dispatchJob` | Payment records, wallets, distance-based fee slabs, dispatch jobs |

### Reviews, chat and media
| Method | Path | Purpose |
|---|---|---|
| CRUD | `/review/driver`, `/review/merchant` | Ratings and reviews (averages recalculated) |
| GET | `/message?orderId=` | Chat history for an order |
| POST | `/upload/single`, `/upload/multiple` | Upload to Cloudinary (`file` / `files`) |

---

## Real-time events (Socket.IO)

Clients connect to a namespace and send their JWT in `handshake.auth.token`.

| Namespace | Client → server | Server → client |
|---|---|---|
| `/drivers` | `driver:goOnline {lat,lng}`, `driver:goOffline`, `driver:location_update {orderId,lat,lng}`, `order:accept`, `order:reject`, `driver:atRestaurant`, `driver:pickup`, `driver:reachedDrop`, `driver:delivered`, `order:verifyDeliveryOtp {orderId,otp}`, `driver:sync` | `order:new_request`, `order:accepted`, `order:atRestaurant:confirmed`, `order:pickup:confirmed`, `order:reachedDrop:confirmed`, `order:awaitingOtp`, `otp:verified`, `otp:error`, `order:cancelled`, `driver:sync`, `order:error` |
| `/customers` | `customer:sync {orderId}`, `order:cancel {orderId,reason}` | `order:update` (status, driver details, driver position, destination), `driver:location_update` (live position and ETA), `order:delivery_otp`, `order:delivered`, `order:cancelled` |
| `/chat` | `chat:join {orderId}`, `message:send {orderId,content}`, `chat:typing`, `chat:stop_typing`, `message:read` | `chat:joined`, `message:receive`, `message:sent`, `chat:typing`, `chat:stop_typing`, `message:read` |
| `/merchants` | (connect / disconnect; saves the merchant's socket id) | n/a |

Rooms: `customer:<customerId>` (customer namespace), `order:<orderId>` (chat and driver notifications).

---

## Data model summary

| Model | Purpose / key fields |
|---|---|
| `Admin` | Platform admin (name, email, bcrypt password, OTP) |
| `Business_Owner` | Merchant account (owner name, email, phone, OTP, socket/FCM ids) |
| `Merchant` | A store: `OwnerId`, category, business location and coordinates, hours, verification docs, branding, approval status, rating |
| `Business_Staff` | Staff member under an owner, with `roles[{role, merchantIds[]}]` |
| `Merchant_BankDetail` | Payout accounts per store, one primary |
| `Customer` / `Address` | Customer profile and delivery preferences / saved addresses with coordinates |
| `Driver` | Profile, documents (ID, licence, vehicle), GeoJSON `location` (2dsphere), `isOnline`, `isOnOrder`, rating |
| `RestaurantItem` / `GroceryItem` / `PharmacyItem` | Item types sharing base fields (merchant, category, catalog, price, availability) |
| `Category`, `FoodType`, `Catalog`, `Promotional_Catalog`, `Inventory` | Catalog structure |
| `Cart` | Cart line items (item type, variants, add-ons) |
| `Order` | Root order → `orders[]` per-merchant sub-orders (items, fees, tip, tax, totals, `timeline[]`, status) + `driverId`, `deliveryOtp`, payment info, two-way ratings |
| `Message` | Chat message per order (sender/recipient type and id, read flag) |
| `Fee` | Distance-range fee slab (delivery, service, tax, currency) |
| `Driver_Review`, `Merchant_Review` | Ratings and reviews |
| `Wallet`, `Payment`, `DispatchJob` | Wallet balance, payment records, dispatch jobs |

---

## Getting started

### Prerequisites
- Node.js 18+ and npm
- A MongoDB instance (local or Atlas)
- Gmail SMTP credentials (app password), a Cloudinary account and a Twilio account for email, media and SMS

### Environment
Create a `.env` file in the project root:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/x7
JWT_SECRET=change-me

# Email (Gmail SMTP)
SMTP_USER=you@example.com
SMTP_PASS=your-app-password

# Cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Twilio (SMS)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=+10000000000
```

### Install and run

```bash
npm install
npm start          # runs: nodemon x7.js  (API + Socket.IO on PORT, default 5000)
```

The API is served at `http://localhost:5000/api/v1`. Socket.IO namespaces are on the same port (`/customers`, `/drivers`, `/merchants`, `/chat`).

---

## What I built: key engineering decisions

- **One backend for four apps.** Each role has its own Mongoose model. The auth middleware reads the role from the JWT, loads the user from the matching collection, and attaches `req.user = { id, role, doc }`. `restrictTo(...roles)` then guards admin-only routes.
- **Owner/store split for merchants.** Login identity (`Business_Owner`) is kept separate from storefronts (`Merchant`), so one owner can run several outlets. Staff are assigned roles per outlet (`roles[{ role, merchantIds[] }]`).
- **Multi-merchant order document.** The root `Order` holds one sub-order per merchant, each with its own status `timeline[]`, fees and totals. This allows status tracking per merchant and per-merchant views on the dashboard from a single checkout.
- **Prices calculated on the server.** `buildOrderItem` loads each item from its type-specific collection, checks availability and the selected variant, and recalculates unit price, add-ons and line totals. It does not use prices sent by the client.
- **Separate collections for each item type.** Restaurant, grocery and pharmacy items have different fields (variants and add-ons vs. pieces and expiry vs. stock). A small resolver (`getItemModelByType`) picks the right model wherever items are read.
- **Geo search inside MongoDB.** Store discovery calculates great-circle distance in the aggregation pipeline, so the database does the radius filter, sort, `$lookup` and pagination (`$facet`) in one round trip. Driver positions are stored as GeoJSON with a `2dsphere` index.
- **Socket.IO namespaces per app.** Each app connects to `/customers`, `/drivers`, `/merchants` or `/chat` with JWT-authenticated handshakes. A shared `getIO()` singleton lets REST controllers (e.g. order creation) push events. Payload builders in `utils/` (`buildDriverOrderResponse`, `buildOrderAcceptedPayload`, `emitCustomerOrderUpdate`) give every event a consistent shape.
- **Delivery OTP as proof of delivery.** A 4-digit code is created on arrival, stored only as a SHA-256 hash with a 30-minute expiry, and checked before the order is marked delivered and the driver is released.
- **State re-sync after reconnects.** `driver:sync` and `customer:sync` rebuild the current state of an active order, so mobile clients recover after the app is backgrounded or the network drops.
- **Uploads without temp files.** Multer memory storage plus `streamifier` streams uploads directly to Cloudinary.
- **Consistent API responses.** `utils/response.js` wraps every response as `{ status, message, data, meta? }`, and a shared pagination service returns the same `pagination` block for `find()` and aggregation queries.
