# Campus Placement Portal - Flutter Mobile App

A full-featured cross-platform Flutter mobile application for the **Campus Placement & Drive Automation Portal**, connecting to the exact same backend API and MongoDB database.

---

## 📱 Features by Role

### 1. 🎓 Student Portal
- **Eligibility Engine**: Real-time eligibility evaluation on drives with criteria badges (CGPA, Branch, Backlogs).
- **One-Click Apply**: Instant application submission to active drives.
- **Application Status Tracker**: Live visual timeline tracking stage progression:
  `Applied` ➔ `Shortlisted` ➔ `OA` ➔ `Interview` ➔ `Offered` / `Rejected`.
- **Interview & Offer Details**: View scheduled interview time, mode (Online/Onsite), location, and final offer CTC.
- **Academic Profile**: View verified academic records (locked by TPO) and update public resume link.
- **Student Account Claim**: First-time student registration flow verifying Roll Number & Email.

### 2. 💼 Recruiter Portal
- **Managed Drives**: View all drives assigned to the recruiter.
- **Candidate Pipeline**: Filter applicants by stage (`ALL`, `APPLIED`, `SHORTLISTED`, `OA`, `INTERVIEW`, `OFFERED`, `REJECTED`).
- **Review Applicants**: View student roll number, department, CGPA, backlogs, and resume link.
- **Stage Progression**: Move candidates to the next stage with feedback remarks, interview slot scheduling, or offer CTC.

### 3. 🏛️ Admin / TPO Portal
- **Analytics Overview**: Real-time KPI cards for Total Students, Registered Students, Active Drives, and Total Offers.
- **Recent Audit Logs**: Live feed of portal activity.
- **Drives Management**: Publish new placement drives specifying branch eligibility, package, min CGPA, max backlogs, deadline, and assigned recruiter.
- **Student Directory**: Search and filter students by name, roll number, department, and registration status.
- **Recruiter Management**: Create new recruiter login credentials.

---

## ⚙️ Backend Connection

The mobile app connects to the same Express + MongoDB backend (`mini-superset/backend`).

### Default IP Addressing:
- **Android Emulator**: Uses `http://10.0.2.2:5000/api` (automatically routes to your computer's `localhost:5000`).
- **Windows / Web / iOS Simulator**: Uses `http://localhost:5000/api`.
- **Physical Phone (over Wi-Fi)**: Tap the ⚙️ **Settings** icon on the Login screen and enter your local computer's IP:
  ```
  http://192.168.x.x:5000/api
  ```

---

## 🚀 How to Run

### Step 1: Ensure Backend is Running
From `mini-superset/backend`:
```powershell
npm run dev
```

### Step 2: Run Flutter App
From `mini-superset/mobile`:

```powershell
# Run on connected Android device or emulator:
flutter run

# Run on Chrome (Web):
flutter run -d chrome

# Run on Windows desktop:
flutter run -d windows
```

---

## 🔑 Demo Test Accounts

Tap the quick-fill chips on the login screen or use these credentials:

| Role | Email | Password | Details |
|---|---|---|---|
| **Admin / TPO** | `tpo@college.edu` | `ChangeMe123` | Full TPO analytics & drive control |
| **Student** | `aarav@college.edu` | `Password123` | Roll: `21CS001` (Eligible student) |
| **Student** | `diya@college.edu` | `Password123` | Roll: `21IT014` (Registered student) |
| **Claim Student** | `rohan@college.edu` | *Set during claim* | Roll: `21EC022` (Claim account workflow) |
| **Recruiter** | `recruiter@google.com` | `Password123` | Google campus talent team |
| **Recruiter** | `recruiter@microsoft.com` | `Password123` | Microsoft talent team |
