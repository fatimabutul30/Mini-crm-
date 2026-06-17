# Client Lead Management System (Mini CRM)

A premium, full-stack CRM (Customer Relationship Management) web application designed to manage client leads generated from website contact forms. This project showcases a REST API architecture, secure token-based authentication, and a sleek modern dashboard interface.

---

## Features

### 1. Website Lead Generation
- **Public Landing Page (`index.html`)**: Interactive homepage representing a services firm with a sleek, client-facing "Request a Consultation" form.
- **Auto-Capture**: Submissions are instantly stored in the MongoDB database, classified under the "New" status, with the source set as "Website Contact Form".

### 2. Admin Authentication
- **Secure Admin Login Gateway (`login.html`)**: Clean, glassmorphic login interface with frontend input validations and error toasts.
- **Route Protection**: Automatic redirection to login if unauthenticated users try to access the dashboard.
- **JWT Middleware**: Protected backend API endpoints verified via signed JSON Web Tokens.
- **Auto-Seeding**: Automatic generation of default admin credentials on initial server startup.

### 3. CRM Dashboard & Management
- **Dashboard Stat Cards**: Dynamic metrics displaying Total, New, Contacted, and Converted leads.
- **Advanced Query Filters**: Real-time search (by name, email, or source), status filtering, and sorting (by date ascending or descending).
- **Interactive CRM Table**: Clean data table listing leads with actions (View, Edit, Delete).
- **Activity Log & Notes**: Quick follow-up tracker inside lead details enabling status transitions and note updates directly.
- **Modals & Indicators**: Fluid modal dialogue forms, instant Toast notifications, and loading overlays.

---

## Technology Stack

- **Frontend**: Vanilla HTML5, CSS3 (variables, grid/flexbox, animations), Javascript (ES6 fetches).
- **Backend**: Node.js + Express.js.
- **Database**: MongoDB + Mongoose.
- **Security**: JWT (jsonwebtoken) & bcryptjs (password hashing).

---

## Folder Structure

```
mini-crm/
│
├── backend/
│   ├── config/
│   │   └── db.js            # MongoDB Mongoose connection
│   ├── models/
│   │   ├── Lead.js          # Mongoose Lead schema
│   │   └── User.js          # Mongoose Admin User schema
│   ├── controllers/
│   │   ├── leadController.js# Leads CRUD and analytics logic
│   │   └── authController.js# Login validation and user seeding
│   ├── middleware/
│   │   └── authMiddleware.js# Bearer JWT verification
│   ├── routes/
│   │   ├── leadRoutes.js    # Lead endpoints routing
│   │   └── authRoutes.js    # Auth endpoints routing
│   └── server.js            # Express server & static hosting
│
├── frontend/
│   ├── index.html           # Public landing website (Lead Form)
│   ├── login.html           # Admin Login interface
│   ├── dashboard.html       # CRM administrator dashboard
│   ├── css/
│   │   └── style.css        # Responsive stylesheet
│   └── js/
│       ├── api.js           # Fetch request wrapper & toast/loader components
│       ├── login.js         # Authentication handler
│       └── dashboard.js     # Lead table UI manager & CRUD operations
│
├── .env                     # Configuration variables
├── package.json             # NPM dependencies & running scripts
└── README.md                # System documentation
```

---

## REST API Reference

### Authentication Endpoints
- `POST /api/auth/login` - Authenticate admin credentials and return signed JWT.
- `GET /api/auth/me` - [Protected] Return current administrator profile.

### Lead Management Endpoints
- `POST /api/leads` - [Public] Create a new lead (accessible by landing page contact forms).
- `GET /api/leads` - [Protected] Fetch leads matching filter parameters & dashboard metrics.
- `GET /api/leads/:id` - [Protected] Get complete details of a single lead.
- `PUT /api/leads/:id` - [Protected] Update fields, status, or follow-up notes.
- `DELETE /api/leads/:id` - [Protected] Delete a lead record.

---

## Setup & Installation Instructions

### Prerequisites
1. **Node.js** (v14 or higher recommended)
2. **MongoDB** (Ensure local MongoDB service is running, or get a MongoDB Atlas connection string)

### 1. Extract and Install Dependencies
Navigate to the root directory `mini-crm/` and install npm modules:
```bash
npm install
```

### 2. Configure Environment Variables
Open the `.env` file in the root directory to confirm configuration:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/mini-crm
JWT_SECRET=super_secret_crm_jwt_token_key_123
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```
*Note: If using MongoDB Atlas, replace `MONGO_URI` with your connection string.*

### 3. Run the Server
Start the development server:
```bash
npm run dev
```
Or start in production mode:
```bash
npm start
```
The server will boot and display:
```text
MongoDB Connected: 127.0.0.1
Default admin user seeded: admin
Server running on port 5000
```

### 4. Access the Application
- Open your browser and navigate to: **`http://localhost:5000`** (this loads the public landing page).
- Submit a consultation request form to generate a lead.
- Click **Admin Portal** in the top navigation or go to **`http://localhost:5000/login.html`**.
- Sign in using the default credentials:
  - **Username**: `admin`
  - **Password**: `admin123`
- You will be redirected to the Admin CRM Dashboard, showing your generated leads and statistics cards.
