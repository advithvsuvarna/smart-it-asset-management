# Smart IT Asset & Software License Management System

A comprehensive full-stack web application for managing IT assets, software licenses, and vendor contracts.

## Tech Stack

- **Frontend**: React (Vite) + Tailwind CSS
- **Backend**: Node.js + Express
- **Database**: MongoDB
- **Authentication**: JWT with Role-Based Access Control

## Features

- Dashboard with analytics and charts
- Hardware Asset Management
- Software Inventory Management
- License Management & Compliance Tracking
- Vendor & Contract Management
- Asset Discovery Simulation
- Ticket Integration
- Reports & Export (PDF/CSV)
- Alerts & Notifications
- Role-Based Access Control

## Installation

1. Install all dependencies:
```bash
npm run install-all
```

2. Configure environment variables:
   - Copy `backend/.env.example` to `backend/.env`
   - Update MongoDB connection string and JWT secret

3. Run the application:
```bash
npm run dev
```

Frontend: http://localhost:5173
Backend: http://localhost:5000

## Default Users

- **Admin**: admin@example.com / admin123
- **IT Technician**: tech@example.com / tech123
- **Viewer**: viewer@example.com / viewer123

## User Roles

1. **Admin**: Full access to all features
2. **IT Technician**: Can manage assets and licenses
3. **Viewer**: Read-only access
