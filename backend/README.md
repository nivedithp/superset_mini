# Placement Portal API (Phase 1 + 2)

```
cp .env.example .env     # set MONGO_URI and JWT_SECRET
npm install
npm run seed:admin       # creates the TPO login from .env
npm run dev
```

## Flow
1. TPO logs in -> uploads `sample_students.csv` (`POST /api/admin/students/upload`, field `file`).
2. Students register with **email + roll number** to claim their locked record.
3. TPO creates recruiter accounts and drives (optionally assigning a recruiter).
4. Students see eligibility badges, apply; recruiters move applicants through the pipeline.

## Endpoints
| Role | Method & path |
|---|---|
| Public | `POST /api/auth/register` (student), `POST /api/auth/login` (optional `role`), `GET /api/auth/me` |
| Admin | `POST /api/admin/students/upload`, `GET /api/admin/students`, `GET/POST /api/admin/recruiters`, `GET/POST /api/admin/drives`, `PUT /api/admin/drives/:id`, `GET /api/admin/analytics`, `GET /api/admin/audit-logs` |
| Student | `GET/PATCH /api/student/profile`, `GET /api/student/drives`, `POST /api/student/drives/:driveId/apply`, `GET /api/student/applications` |
| Recruiter | `GET /api/recruiter/drives`, `GET /api/recruiter/drives/:driveId/applicants`, `PATCH /api/recruiter/applications/:id/status`, `PATCH /api/recruiter/drives/:driveId/applications/bulk-status` |

Pipeline rules: Applied -> Shortlisted -> OA -> Interview -> Offered, with Rejected allowed at any non-terminal step. Offered/Rejected are final.
