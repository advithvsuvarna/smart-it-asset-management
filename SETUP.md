# Setup Guide - Smart IT Asset Management System

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (v5 or higher)
- npm or yarn

## Installation Steps

### 1. Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
cd ..
```

### 2. Configure Environment Variables

Create a `.env` file in the `backend` directory:

```bash
cd backend
copy .env.example .env
```

Edit the `.env` file with your configuration:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/it-asset-management
JWT_SECRET=your_secure_jwt_secret_key_here
JWT_EXPIRE=7d
NODE_ENV=development
```

### 3. Start MongoDB

Make sure MongoDB is running on your system:

**Windows:**
```bash
net start MongoDB
```

**macOS/Linux:**
```bash
sudo systemctl start mongod
```

Or use MongoDB Atlas (cloud) by updating the MONGODB_URI in .env

### 4. Seed the Database (Optional but Recommended)

Populate the database with demo data:

```bash
cd backend
node seed.js
```

This will create:
- 5 demo users (Admin, IT Technician, Viewers)
- 5 vendors
- 8 software entries
- 5 hardware assets
- 5 licenses
- 3 tickets
- 3 notifications

### 5. Run the Application

**Option A: Run both frontend and backend together (from root directory)**
```bash
npm run dev
```

**Option B: Run separately**

Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

### 6. Access the Application

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000

## Demo Login Credentials

After seeding the database, use these credentials:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | admin123 |
| IT Technician | tech@example.com | tech123 |
| Viewer | viewer@example.com | viewer123 |

## Features Overview

### 1. Dashboard
- Real-time statistics and analytics
- Interactive charts (Pie & Bar charts)
- Cost analysis
- Compliance status overview
- Alert summaries

### 2. Hardware Asset Management
- Add/Edit/Delete assets
- Assign assets to employees
- Track asset lifecycle
- Filter by status, category, department
- Warranty tracking

### 3. Software Inventory
- Manage software catalog
- Track installations per device
- Software categorization
- Version tracking

### 4. License Management
- Complete license tracking system
- Auto-calculate available licenses
- Compliance detection (Compliant/Overused/Underused)
- License allocation and revocation
- Expiry alerts
- Cost tracking

### 5. Vendor Management
- Vendor contact information
- Contract tracking
- AMC management

### 6. Ticket System
- Create IT support tickets
- Link tickets to assets
- Priority and status tracking
- Assignment workflow

### 7. Asset Discovery
- Simulated network scanning
- Auto-detect devices and software
- Bulk import functionality

### 8. Reports & Export
- Cost analysis reports
- License compliance reports
- Expiry reports
- CSV export functionality

### 9. Notifications
- License expiry alerts
- Warranty expiry alerts
- License overuse warnings
- Real-time notification center

### 10. Security
- JWT authentication
- Role-based access control
- Protected routes
- Audit logging

## User Roles & Permissions

### Admin
- Full access to all features
- Can delete any record
- User management
- System configuration

### IT Technician
- Manage assets, software, licenses
- Create and update tickets
- View all reports
- Cannot delete records

### Viewer
- Read-only access
- View dashboards and reports
- Create tickets
- Cannot modify data

## Technology Stack

### Frontend
- React 18 with Vite
- Tailwind CSS for styling
- React Router for navigation
- Recharts for data visualization
- Axios for API calls
- React Hot Toast for notifications
- Lucide React for icons

### Backend
- Node.js with Express
- MongoDB with Mongoose
- JWT for authentication
- bcryptjs for password hashing
- Express Validator for input validation

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running
- Check MONGODB_URI in .env file
- Verify MongoDB port (default: 27017)

### Port Already in Use
- Change PORT in backend/.env
- Update proxy in frontend/vite.config.js

### CORS Issues
- Verify backend URL in frontend API calls
- Check CORS configuration in backend/server.js

### Dependencies Issues
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

## Production Deployment

### Backend
1. Set NODE_ENV=production in .env
2. Use a production MongoDB instance
3. Set a strong JWT_SECRET
4. Enable HTTPS
5. Configure proper CORS origins

### Frontend
```bash
cd frontend
npm run build
```
Deploy the `dist` folder to your hosting service.

## API Documentation

Base URL: `http://localhost:5000/api`

### Authentication
- POST `/auth/login` - User login
- POST `/auth/register` - User registration
- GET `/auth/me` - Get current user

### Assets
- GET `/assets` - Get all assets
- POST `/assets` - Create asset
- PUT `/assets/:id` - Update asset
- DELETE `/assets/:id` - Delete asset

### Licenses
- GET `/licenses` - Get all licenses
- POST `/licenses` - Create license
- POST `/licenses/:id/allocate` - Allocate license
- POST `/licenses/:id/revoke/:allocationId` - Revoke license

### Dashboard
- GET `/dashboard/stats` - Get dashboard statistics

### Reports
- GET `/reports/assets/csv` - Export assets
- GET `/reports/licenses/csv` - Export licenses
- GET `/reports/cost-analysis` - Cost analysis report

## Support

For issues or questions, please check the documentation or create an issue in the repository.

## License

MIT License - Feel free to use this project for learning and commercial purposes.
