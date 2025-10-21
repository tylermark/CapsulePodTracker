# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Pod Scheduler** is a real-time manufacturing tracking application for bathroom pod assembly. It manages 5 production pods through 14 standardized manufacturing tasks per pod, with automatic deadline calculation from inspection dates.

The application replaces manual Excel-based tracking with a web application featuring dual parallel production lines, real-time task collaboration, and inspection-driven scheduling.

## Development Commands

### Initial Setup
```bash
# Install all dependencies (root + backend + frontend)
npm run install-all

# Or manual setup:
npm install && cd backend && npm install && cd ../frontend && npm install
```

### Running the Application
```bash
# Development mode (both servers concurrently)
npm run dev

# Backend only (Express server on port 5000)
npm run server
cd backend && npm run dev

# Frontend only (React dev server on port 3000)
npm run client

# Production build
npm run build
```

### Testing
```bash
# Run frontend tests
cd frontend && npm test

# Run backend tests (if configured)
cd backend && npm test
```

### Key Ports
- **Backend API**: http://localhost:5000
- **Frontend App**: http://localhost:3000
- **Frontend proxy** (in package.json) routes to backend

## Architecture Overview

### Full-Stack Structure
```
pod-scheduler/
├── backend/                    # Express.js API server
│   ├── server.js              # Main server with all routes and PodScheduler class
│   ├── data/                  # JSON data persistence
│   │   ├── pods-data.json     # Pod and task data
│   │   ├── settings.json      # App settings
│   │   └── backups/           # Auto-backups (max 5)
│   └── uploads/               # File upload directory
│
├── frontend/                   # React 18 SPA
│   ├── src/
│   │   ├── App.js             # Main tabbed interface
│   │   ├── contexts/          # ThemeContext for light/dark mode
│   │   ├── hooks/             # Custom hooks (useToast, useOnlineStatus)
│   │   ├── utils/             # apiClient with retry logic
│   │   └── components/        # React components by feature
│   └── public/                # Static assets
│
└── sample-data/               # Excel sample files for testing
```

### Backend Architecture (server.js)

The backend is monolithic (single file) with core features:

1. **PodScheduler Class** (lines 59-1000+)
   - Pod management and state
   - Task template initialization (14 standardized tasks per pod)
   - Date calculations (inspection date → target dates)
   - Task generation and bulk operations

2. **Data Persistence**
   - JSON file storage: `pods-data.json` and `settings.json`
   - Auto-backup system (keeps max 5 backups before/after changes)
   - Data directory: `backend/data/`

3. **API Endpoints Organization**
   - Pod management: `/api/pods/*` endpoints
   - Task management: `/api/detailed-tasks/*` endpoints
   - Offline tasks: `/api/offline-tasks/*` endpoints (pre-production work)
   - Settings: `/api/settings/*` endpoints
   - Analytics: `/api/analytics/*` endpoints (dashboard data)
   - File upload: POST `/api/upload` (Excel parsing)

4. **Key Constants**
   - `START_DATE`: October 17, 2025 (reference baseline)
   - `MAX_BACKUPS`: 5 (automatic backup rotation)
   - Pods: 5 pods total (Pod A1, B1, A2, B2, A3)

### Frontend Architecture

1. **Tab-Based Navigation** (App.js)
   - "Production Lines" tab: Real-time pod status, task generation, inspection dates
   - "Task Tracking" tab: All tasks with filtering (pod, assignee, status, station)
   - "Dashboard" tab: Analytics, bottleneck detection, time tracking
   - "Offline Tasks" tab: Pre-production task tracking
   - "Settings" tab: Configuration (work hours, team members, task templates)

2. **Component Organization**
   - **Pod Management**: `PodManagement.js` - inspection date editing, task generation
   - **Task Management**: `TaskManagement.js` - CRUD operations on tasks
   - **Production Lines**: `ProductionLines.js` - visual pod status display
   - **Dashboard**: `Dashboard.js` - analytics and bottleneck reporting
   - **Offline Tasks**: `OfflineTasks.js` - pre-production tracking
   - **Settings**: `UnifiedSettings.js` - app configuration

3. **API Communication**
   - `utils/apiClient.js`: Axios client with:
     - Automatic retry logic (3 retries with exponential backoff)
     - Network error handling
     - Request/response logging
     - Error standardization via `handleApiCall()`

4. **Custom Hooks**
   - `useToast()`: Toast notifications (success, error, warning, info)
   - `useOnlineStatus()`: Online/offline status detection
   - `useTheme()`: Light/dark mode persistence

## Core Business Logic

### Task Template System
- **14 Standard Tasks Per Pod**: Each pod receives all 14 tasks when generated
- **Task Properties**: Name, assignee, station, days before inspection, estimated minutes
- **Generated Task Dates**: Calculated backwards from inspection date
  - Example: If inspection is 2025-11-15 and task has "5 days before inspection", target date = 2025-11-10

### Date Calculation System
- **Inspection-Driven Scheduling**: All task dates derive from pod's inspection date
- **Days Before Inspection Parameter**: Each task template has this value
- **Automatic Recalculation**: Changing inspection date updates ALL task target dates
- **Backwards Calculation**: Uses moment.js to subtract days from inspection date

### Pod Status Logic
- **Color-Coded Alerts**:
  - Red: Overdue (tasks past due date)
  - Yellow: Urgent (tasks due in 1-3 days)
  - Orange: Caution (tasks due in 4-7 days)
  - Green: On-track (tasks due in 8+ days)

### Offline Tasks
- **Pre-Production Phase**: Tasks completed before production schedule starts
- **Separate Tracking**: Tracked independently from main pod tasks
- **Time Tracking**: Records actual hours/minutes spent on offline work

## Key Implementation Details

### Data Models

**Pod Object**:
```javascript
{
  id: "Pod A1",
  inspectionDate: "YYYY-MM-DD",
  completionDate: "YYYY-MM-DD",
  daysBeforeInspection: 5,
  line: "A" | "B",
  currentStation: number,
  startDate: "YYYY-MM-DD"
}
```

**Task Object**:
```javascript
{
  taskId: "unique-id",
  podId: "Pod A1",
  name: "Task Name",
  status: "Pending" | "In Progress" | "Complete",
  assignee: "Name",
  station: "Station Name",
  targetDate: "YYYY-MM-DD",
  actualStartDate: "YYYY-MM-DD",
  actualEndDate: "YYYY-MM-DD",
  estimatedMinutes: number,
  actualHours: number,
  actualMinutes: number,
  notes: string,
  category: string
}
```

### Backup System
- **Automatic Backups**: Created before and after data modifications
- **File Format**: `pods-data-YYYY-MM-DD_HH-MM-SS.json`
- **Retention**: Only 5 most recent backups kept (automatic cleanup)
- **Recovery**: Manual restoration from `/backend/data/backups/` directory

### File Upload
- **Multer Configuration**: Files uploaded to `backend/uploads/`
- **Excel Parsing**: XLSX library reads Excel files
- **Expected Format**: "Delays" and "Tasks" sheets with specific columns
- **Date Format**: YYYY-MM-DD required for date columns

## Common Development Tasks

### Adding a New API Endpoint
1. Add route handler to `backend/server.js`
2. Follow existing endpoint naming: `/api/feature/action`
3. Use helper functions for data loading/saving
4. Return JSON with consistent structure: `{ success: boolean, data: ?, error: ? }`
5. Test with `curl` or Postman before frontend integration

### Adding a New Task Template Property
1. Update task template definition in `initializeTaskTemplates()` (server.js)
2. Update frontend `TaskManagement.js` to display/edit new property
3. Update API response to include new property
4. Update `createTaskFromTemplate()` to copy property to generated tasks

### Modifying Pod Management Logic
- Find `PodScheduler` class in `server.js`
- Most pod operations use `updatePod()`, `generateTasksForPod()`, `calculateTargetDate()`
- Date calculations use moment.js: `moment(date).subtract(days, 'days')`

### Adding Settings
1. Add property to default `appSettings` object (line ~20 in server.js)
2. Add GET/PUT endpoints for the setting
3. Add UI component in `UnifiedSettings.js`
4. Persist to `backend/data/settings.json`

## Performance Considerations

### Frontend
- **React Hooks**: Use functional components with proper hook dependencies
- **Memoization**: Consider `React.memo()` for frequently re-rendering components
- **API Calls**: Dashboard refreshes every 30 seconds; adjust interval if needed
- **Offline Support**: App detects offline status via `useOnlineStatus()` hook

### Backend
- **File I/O**: Data persistence is synchronous (blocking); consider async refactor for large datasets
- **Backup Cleanup**: Runs on every data save; monitor for performance impact
- **JSON Size**: As task count grows, consider database migration
- **CORS**: Currently allows all origins; restrict in production

## Testing

### Frontend Testing
```bash
cd frontend && npm test
```
- Uses Jest + React Testing Library
- Tests are in `src/**/*.test.js` files

### Manual Testing Checklist
- [ ] Create pod with inspection date
- [ ] Generate 14 tasks for pod
- [ ] Change pod inspection date → verify all task dates recalculate
- [ ] Mark tasks complete → verify status updates
- [ ] Add offline task → verify tracked separately
- [ ] Toggle dark/light mode → verify persistence
- [ ] Go offline → verify toast notification
- [ ] Filter tasks by assignee/station/status

## Deployment Notes

### Production Build
```bash
npm run build
```
- Frontend builds to `frontend/build/`
- Backend serves static files from `frontend/build/` in production

### Environment Variables
- `PORT`: Backend port (default: 5000)
- `NODE_ENV`: Set to "production"
- `REACT_APP_API_URL`: Frontend API endpoint (defaults to `/api` path)

### CORS Configuration
- Currently allows all origins
- Restrict to specific domain in production: `app.use(cors({ origin: 'https://yourdomain.com' }))`

## Debugging Tips

1. **Backend Logging**: Check `console.log()` output in terminal running `npm run server`
2. **Frontend Errors**: Open browser DevTools (F12) → Console tab
3. **API Errors**: Use browser Network tab to inspect request/response
4. **State Issues**: React DevTools browser extension helpful for component state inspection
5. **Date Issues**: Verify moment.js timezone settings; logs include ISO timestamps for debugging

## Common Issues

1. **Tasks not generating**: Check task templates are initialized in `initializeTaskTemplates()`
2. **Date calculations off by a day**: Verify moment.js uses correct timezone/locale
3. **Backup directory missing**: Auto-created on first data write; check file permissions
4. **CORS errors**: Verify frontend proxy setting in `frontend/package.json`
5. **Port conflicts**: Use `npx kill-port 3000 5000` to free ports

## Code Style

- **Backend**: JavaScript (ES6+), single `server.js` file
- **Frontend**: React 18, functional components, hooks
- **Naming**: camelCase for variables/functions, PascalCase for React components/classes
- **Comments**: Minimal comments; prefer self-documenting code with clear names
