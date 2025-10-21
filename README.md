# 🏗️ Bathroom Pod Production Tracker

A streamlined web application for tracking bathroom pod production with inspection-driven scheduling. Manages 5 pods with 14 standardized tasks each, replacing Excel-based tracking with real-time collaboration.

## Features

### 🏗️ Pod Overview
- **5 Pod Management**: Track Pod 1 through Pod 5 simultaneously
- **Inspection Scheduling**: Set inspection dates and auto-calculate all task deadlines
- **Visual Countdown**: See days until each pod's inspection
- **Status Alerts**: Color-coded warnings (overdue, urgent, caution, on-track)
- **Quick Actions**: Generate all 14 tasks for a pod with one click
- **Deadline Tracking**: Automatic alerts for tasks due in next 7 days

### 📋 Task Tracking
- **14 Standardized Tasks**: Same workflow for every pod
- **Real-time Updates**: Instant status changes visible to all users
- **Detailed Records**: Track assignee, station, target date, estimated minutes
- **Advanced Filtering**: Find tasks by pod, assignee, status, station, category
- **Progress Monitoring**: Update actual hours/minutes vs estimated
- **Notes & Comments**: Document issues, delays, or special requirements

### 🎯 Inspection-Driven Scheduling
- **Backwards Calculation**: All task dates calculated from inspection date
- **Automatic Updates**: Change inspection date → all tasks recalculate
- **Buffer Management**: Configurable days before inspection (default: 5 days)
- **Target Dates**: Each task has specific "days before inspection" value
- **No Manual Dates**: System handles all date calculations automatically

## Tech Stack

### Backend
- **Node.js** with Express framework
- **xlsx** library for Excel file parsing
- **moment.js** for date calculations
- **multer** for file uploads
- **CORS** enabled for cross-origin requests

### Frontend
- **React 18** with functional components and hooks
- **Recharts** for interactive charts and visualizations
- **Axios** for API communication
- **Moment.js** for date formatting
- **Responsive CSS Grid** for modern layouts

## Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn package manager

### Quick Start
```bash
# Clone or download the project
cd pod-scheduler

# Install all dependencies (root, backend, and frontend)
npm run install-all

# Start both backend and frontend in development mode
npm run dev
```

### Manual Setup
```bash
# Install root dependencies
npm install

# Setup backend
cd backend
npm install
cd ..

# Setup frontend
cd frontend
npm install
cd ..
```

### Running the Application
```bash
# Development mode (both servers)
npm run dev

# Or run separately:
npm run server  # Backend only (port 5000)
npm run client  # Frontend only (port 3000)

# Production build
npm run build
```

## Usage Guide

### 1. **Pod Overview Tab**
- View all 5 pods with inspection dates and countdown timers
- See color-coded status (red=overdue, yellow=urgent, orange=caution, green=on-track)
- Click "Edit Date" to change inspection date (auto-recalculates all tasks)
- Click "Generate Tasks" to create all 14 tasks for a pod automatically
- View tasks approaching deadlines in the alert section

### 2. **Task Tracking Tab**
- See all tasks across all pods in one view
- Filter by pod, assignee, status, station, or category
- Click "Add New Task" to manually create a task
- Click "Edit" on any task to update:
  - Status (Pending → In Progress → Complete)
  - Actual start/end dates
  - Actual hours/minutes worked
  - Notes and comments
- Click "Delete" to remove a task

### 3. **Generating Tasks for a Pod**
1. Go to Pod Overview tab
2. Find the pod card
3. Click "Generate Tasks" button
4. System creates all 14 tasks with:
   - Correct assignees (Andrew/Enrique, Jason/Ivan, etc.)
   - Calculated target dates (working backwards from inspection)
   - Proper stations (Pod-Line 1, Pod-Line 2, Pod-Line 3, QC/Misc)
   - Estimated minutes for each task

### 4. **Updating Inspection Dates**
1. Go to Pod Overview tab
2. Click "Edit Date" on the pod
3. Enter new inspection date
4. Optionally adjust "days before inspection" buffer
5. Click "Update Pod"
6. **All 14 task target dates automatically recalculate**

### 5. **Tracking Task Progress**
1. Go to Task Tracking tab
2. Filter to find your tasks (by assignee or pod)
3. Click "Edit" on a task
4. Update:
   - Status to "In Progress" when starting
   - Actual start date
   - Actual hours/minutes as you work
   - Status to "Complete" when finished
   - Actual end date
5. Add notes for any issues or delays
6. Click "Update Task"

## API Endpoints

### Pod Management
- `GET /api/pods` - Get all pods with inspection dates
- `POST /api/pods/inspection` - Add new pod with inspection date
- `PUT /api/pods/:podId/inspection` - Update pod inspection date
- `GET /api/tasks/deadline/:days?` - Get tasks near deadline (default 7 days)
- `POST /api/calculate-target-date` - Calculate target date from inspection date

### Task Management
- `GET /api/detailed-tasks` - Get all tasks (supports filtering by podId, status, assignee, station, category)
- `GET /api/detailed-tasks/pod/:podId` - Get all tasks for specific pod
- `GET /api/detailed-tasks/status/:status` - Get tasks by status
- `GET /api/detailed-tasks/assignee/:assignee` - Get tasks by assignee
- `POST /api/detailed-tasks` - Create new task manually
- `PUT /api/detailed-tasks/:taskId` - Update existing task
- `DELETE /api/detailed-tasks/:taskId` - Delete task
- `POST /api/detailed-tasks/generate-for-pod` - Generate all 14 tasks for a pod
- `POST /api/detailed-tasks/bulk-update` - Bulk update multiple tasks

### Reference Data
- `GET /api/task-templates` - Get 14 standard task templates
- `GET /api/assignees` - Get list of team members
- `POST /api/assignees` - Add new team member
- `GET /api/info` - Get system information (pod count, task count, etc.)

## Deployment

### Local Development
The application runs on:
- **Backend**: http://localhost:5000
- **Frontend**: http://localhost:3000

### Production Deployment
1. Build the frontend: `npm run build`
2. Serve the built files with the Express backend
3. Configure environment variables for production
4. Set up file upload directory permissions
5. Configure CORS for your domain

### Environment Variables
```bash
PORT=5000                    # Backend port
NODE_ENV=production         # Environment mode
UPLOAD_DIR=./uploads        # File upload directory
```

## File Structure
```
pod-scheduler/
├── backend/
│   ├── server.js           # Main Express server
│   ├── package.json        # Backend dependencies
│   └── uploads/            # Uploaded files directory
├── frontend/
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── ScheduleMatrix.js
│   │   │   ├── TimelineChart.js
│   │   │   └── SidePanel.js
│   │   ├── App.js          # Main React component
│   │   ├── App.css         # Styles
│   │   └── index.js        # React entry point
│   ├── public/
│   │   └── index.html      # HTML template
│   └── package.json        # Frontend dependencies
├── sample-data/
│   └── ProductionData.xlsx # Sample Excel file
├── package.json            # Root package file
└── README.md              # This file
```

## Troubleshooting

### Common Issues

1. **Port Already in Use**
   ```bash
   # Kill processes on ports 3000 or 5000
   npx kill-port 3000
   npx kill-port 5000
   ```

2. **Excel Upload Fails**
   - Ensure file has "Delays" and "Tasks" sheets
   - Check column names match exactly
   - Verify date format is YYYY-MM-DD

3. **Matrix Not Loading**
   - Check backend server is running on port 5000
   - Verify API endpoints are accessible
   - Check browser console for errors

4. **Date Calculations Wrong**
   - Verify start date is October 17, 2025
   - Check timezone settings
   - Ensure moment.js is properly installed

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use this project for your manufacturing scheduling needs.

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review the API documentation
3. Examine the browser console for errors
4. Verify Excel file format matches specifications

---

**Built with ❤️ for efficient bathroom pod manufacturing**