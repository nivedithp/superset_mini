Campus Placement & Drive Automation Portal (Mini-Superset) 🎓🚀

A full-stack, cross-platform placement automation platform connecting Students, Recruiters, and Training & Placement Officers (TPO) in real-time. Features a React Web Portal for administrative and desktop workflows, alongside a Flutter Mobile App for on-the-go recruitment, unified by a Node.js/Express REST API and MongoDB.

🏗️ System Architecture
✨ Features by Role
🏛️ 1. Training & Placement Officer (TPO / Admin)
Real-time Analytics Dashboard: Track total students, claimed accounts, active drives, and offers extended.
Student Pre-loading: Bulk upload or manually pre-load verified academic records (CGPA, department, roll number, backlogs) to prevent student self-tampering.
Drive Lifecycle Management: Create, configure, and close placement drives with granular criteria (eligible branches, minimum CGPA, max backlogs, CTC package, and deadlines).
Recruiter Provisioning: Create and assign designated company recruiters to specific drives.
Audit Logs: Immutable audit trail recording every significant platform event (uploads, drive updates, offers).
🎓 2. Student Portal
Verified Account Claiming: First-time students activate accounts by verifying their official college email and roll number, setting their own password.
Dynamic Eligibility Engine: Instant visual feedback on whether the student qualifies for each drive (with specific rejection reasons if ineligible).
One-Click Application: Instantly apply to eligible drives within the deadline window.
Visual Application Stepper: Track application progress stage-by-stage:
Applied
⟶
Shortlisted
⟶
OA (Online Assessment)
⟶
Interview
⟶
Offered / Rejected
Applied⟶Shortlisted⟶OA (Online Assessment)⟶Interview⟶Offered / Rejected
Interview & Offer Management: View interview slots (mode, schedule, meeting link/room) and final CTC offers.
Profile & Resume: Maintain public resume links while verified academic metrics remain securely locked by the TPO.
💼 3. Recruiter Portal
Assigned Drives Overview: Manage only the placement drives assigned to the recruiter.
Candidate Pipeline: View and filter applicants across stages (Applied, Shortlisted, OA, Interview, Offered, Rejected).
Applicant Deep-Dive: Inspect verified CGPA, department, backlogs, and resume directly from candidate cards.
Stage Transitions: Move candidates across recruitment rounds, attach interview slots, provide feedback notes, and roll out official offer packages.
🛠️ Technology Stack
Layer	Technologies
Mobile App	Flutter (Dart), Material 3, Provider State Management, shared_preferences, http
Web Frontend	React 19, Vite, Tailwind CSS, Axios, React Router v7
Backend API	Node.js, Express.js, JWT (jsonwebtoken), Bcrypt.js, Multer, Helmet, Morgan
Database	MongoDB, Mongoose (Aggregation pipelines, indexed unique constraints)
📁 Repository Structure
mini-superset/
├── backend/            # Express.js REST API & MongoDB models
│   ├── scripts/        # Database seed & utility scripts
│   ├── src/
│   │   ├── controllers/# Business logic (admin, student, recruiter, auth)
│   │   ├── middleware/ # Auth verification, role checks, file upload
│   │   ├── models/     # Mongoose schemas (User, Drive, Application, AuditLog)
│   │   ├── routes/     # Express route definitions
│   │   └── utils/      # Eligibility checker, audit logger, sheet parser
│   └── server.js       # App entry point
├── frontend/           # React Web Application
│   ├── src/
│   │   ├── components/ # Protected routes, navbars, badges, UI elements
│   │   ├── context/    # Authentication & global application state
│   │   ├── pages/      # Dashboards for Admin, Student, Recruiter & Login
│   │   └── services/   # Axios API client
│   └── vite.config.js
└── mobile/             # Flutter Cross-Platform Mobile Application
    ├── lib/
    │   ├── config/     # Dynamic API base URL configuration (emulator/device IP)
    │   ├── models/     # Dart data models (User, Drive, Application)
    │   ├── providers/  # Auth & state providers
    │   ├── screens/    # Role-specific screens (Admin, Student, Recruiter, Login)
    │   ├── services/   # HTTP REST services
    │   └── widgets/    # Reusable badges, cards, dialogs
    └── pubspec.yaml
🚀 Quick Start Guide
Prerequisites
Node.js (v18 or higher)
MongoDB (running locally on default port 27017 or MongoDB Atlas URI)
Flutter SDK (v3.13 or higher, optional for running the mobile app)
1. Backend Setup
Open a terminal and navigate to the backend directory:
bash
cd backend
Install dependencies:
bash
npm install
Create a .env file in backend/:
env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/placement_portal
JWT_SECRET=super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
Seed the database with demo users, placement drives, and applications:
bash
npm run seed
Start the backend development server:
bash
npm run dev
The API will start at http://localhost:5000.
2. Frontend Setup (React Web)
In a new terminal, navigate to the frontend directory:
bash
cd frontend
Install dependencies:
bash
npm install
Start the Vite dev server:
bash
npm run dev
Open http://localhost:5173 in your browser.
3. Mobile Setup (Flutter)
In a new terminal, navigate to the mobile directory:
bash
cd mobile
Install Flutter packages:
bash
flutter pub get
Run the application:
bash
# Run on connected Android device / emulator:
flutter run
# Or run in Google Chrome:
flutter run -d chrome

Connecting Physical Devices: When running the mobile app on a physical phone via Wi-Fi:

Ensure your phone and computer are on the same Wi-Fi network.
On the mobile Login screen, tap the ⚙️ (Settings gear icon).
Enter your PC's local IP address: http://<YOUR_PC_IP>:5000/api (e.g. http://192.168.1.100:5000/api).
🔑 Demo Test Accounts

The seed script (npm run seed) populates all three roles with verified credentials:

Role	Email	Password	Details
Admin (TPO)	tpo@college.edu	ChangeMe123	Full administrative control & analytics
Student (Eligible)	aarav@college.edu	Password123	CSE, CGPA: 8.8 (Eligible for top drives)
Student (Registered)	diya@college.edu	Password123	IT, CGPA: 7.4
Student (Unclaimed)	kavya@college.edu	Set during claim	Roll: 21CS099 (Test account claim flow)
Recruiter (Google)	recruiter@google.com	Password123	Google campus talent team
Recruiter (Microsoft)	recruiter@microsoft.com	Password123	Microsoft university talent team
📡 Core API Endpoints
Authentication (/api/auth)
POST /api/auth/register - Student claims pre-loaded record using email + roll number.
POST /api/auth/login - Authenticate users with role validation.
GET /api/auth/me - Fetch current authenticated user.
TPO Admin (/api/admin)
GET /api/admin/analytics - High-level placement statistics and funnel aggregations.
GET /api/admin/drives | POST /api/admin/drives - List and publish placement drives.
GET /api/admin/students | POST /api/admin/students - Query directory & pre-load individual students.
POST /api/admin/students/upload - Bulk student CSV / Excel upload.
GET /api/admin/audit-logs - System-wide event audit logs.
Student (/api/student)
GET /api/student/profile | PATCH /api/student/profile - View profile & update resume link.
GET /api/student/drives - View drives annotated with eligibility criteria & application status.
POST /api/student/drives/:id/apply - Submit drive application (server-side eligibility enforced).
GET /api/student/applications - Application progression pipeline tracker.
Recruiter (/api/recruiter)
GET /api/recruiter/drives - Retrieve assigned drives with pipeline stage counts.
GET /api/recruiter/drives/:id/applicants - Fetch drive candidate pool.
PATCH /api/recruiter/applications/:id/status - Transition applicant status, schedule slots, or extend offers.
📜 License

This project is open-source and available under the MIT License.
