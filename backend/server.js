const express = require('express');
const cors = require('cors');
const XLSX = require('xlsx');
const multer = require('multer');
const moment = require('moment');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;

// Data persistence configuration
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'pods-data.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const MAX_BACKUPS = 5;

// Default settings
let appSettings = {
  companyName: 'Bathroom Pod Production',
  workStartTime: '08:00',
  workEndTime: '17:00',
  workingDaysPerWeek: 5,
  autoAdvancePods: false,
  emailNotifications: true,
  taskTemplates: []
};

// Middleware
app.use(cors());
app.use(express.json());

// Error handling middleware for JSON parsing errors
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    console.error('Bad JSON:', err);
    return res.status(400).json({ 
      error: 'Invalid JSON format',
      message: 'The request body contains invalid JSON. Please check your data format.'
    });
  }
  next();
});

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Multer for file uploads
const upload = multer({ dest: 'uploads/' });

// Start date: October 17, 2025
const START_DATE = moment('2025-10-17');

// Pod scheduling logic
class PodScheduler {
  constructor() {
    this.pods = new Map(); // podId -> { line, station, startDate, status }
    this.delays = [];
    this.tasks = [];
    this.detailedTasks = new Map(); // Enhanced task tracking (taskId -> task object)
    this.offlineTasks = new Map(); // Offline/pre-production tasks (taskId -> task object)
    this.assignees = new Set(); // Track all assignees
    this.taskTemplates = []; // Predefined task templates
    this.offlineTaskTemplates = []; // Offline task templates
    this.initializePods();
    this.initializeTaskTemplates();
    this.initializeOfflineTaskTemplates();
  }

  initializePods() {
    // Initialize pods with station-based workflow
    // Each station has one pod, pods move down daily
    // Lines A and B alternate for new pods
    const today = moment();
    
    const samplePods = [
      { 
        id: 'Pod A1', 
        inspectionDate: today.clone().add(6, 'days').format('YYYY-MM-DD'),
        completionDate: today.clone().add(1, 'days').format('YYYY-MM-DD'),
        daysBeforeInspection: 5,
        line: 'A',
        currentStation: 5, // Final station
        startDate: today.clone().subtract(26, 'days').format('YYYY-MM-DD')
      },
      { 
        id: 'Pod B1', 
        inspectionDate: today.clone().add(13, 'days').format('YYYY-MM-DD'),
        completionDate: today.clone().add(8, 'days').format('YYYY-MM-DD'),
        daysBeforeInspection: 5,
        line: 'B',
        currentStation: 4,
        startDate: today.clone().subtract(19, 'days').format('YYYY-MM-DD')
      },
      { 
        id: 'Pod A2', 
        inspectionDate: today.clone().add(20, 'days').format('YYYY-MM-DD'),
        completionDate: today.clone().add(15, 'days').format('YYYY-MM-DD'),
        daysBeforeInspection: 5,
        line: 'A',
        currentStation: 3,
        startDate: today.clone().subtract(12, 'days').format('YYYY-MM-DD')
      },
      { 
        id: 'Pod B2', 
        inspectionDate: today.clone().add(27, 'days').format('YYYY-MM-DD'),
        completionDate: today.clone().add(22, 'days').format('YYYY-MM-DD'),
        daysBeforeInspection: 5,
        line: 'B',
        currentStation: 2,
        startDate: today.clone().subtract(5, 'days').format('YYYY-MM-DD')
      },
      { 
        id: 'Pod A3', 
        inspectionDate: today.clone().add(34, 'days').format('YYYY-MM-DD'),
        completionDate: today.clone().add(29, 'days').format('YYYY-MM-DD'),
        daysBeforeInspection: 5,
        line: 'A',
        currentStation: 1, // Just started
        startDate: today.format('YYYY-MM-DD')
      }
    ];

    samplePods.forEach(pod => {
      this.pods.set(pod.id, {
        line: pod.line,
        inspectionDate: moment(pod.inspectionDate),
        completionDate: moment(pod.completionDate),
        daysBeforeInspection: pod.daysBeforeInspection,
        currentStation: pod.currentStation,
        startDate: moment(pod.startDate),
        status: 'In Progress'
      });
    });
    
    // Track next line for alternating (starts with B since last pod was A)
    this.nextLine = 'B';
  }

  initializeTaskTemplates() {
    // NEW STATION-BASED WORKFLOW
    // Each station has Day 1 and Day 2 tasks
    // Pods move through stations 1-5 sequentially
    this.stationTasks = {
      'Station 1': {
        day1: [
          { name: 'Walls', category: 'Structure', estimatedHours: 4 },
          { name: 'Electrical Rough', category: 'Electrical', estimatedHours: 2 },
          { name: 'Plumbing Rough', category: 'Plumbing', estimatedHours: 2 },
          { name: 'Set Wall', category: 'Structure', estimatedHours: 6 }
        ],
        day2: [
          { name: 'Drywall Install', category: 'Drywall', estimatedHours: 4 },
          { name: 'Angle 2', category: 'Finishing', estimatedHours: 2 }
        ]
      },
      'Station 2': {
        day1: [
          { name: 'Angle 3 Mud', category: 'Finishing', estimatedHours: 2 },
          { name: 'Cut Clean-out Hole', category: 'Plumbing', estimatedHours: 1 },
          { name: 'Mud/Tape 1', category: 'Finishing', estimatedHours: 2 },
          { name: 'Plumbing Re-In 3 box', category: 'Plumbing', estimatedHours: 1 }
        ],
        day2: [
          { name: 'Mud/Tape 2', category: 'Finishing', estimatedHours: 2 }
        ]
      },
      'Station 3': {
        day1: [
          { name: 'Primer - 1st Coat', category: 'Painting', estimatedHours: 1.5 },
          { name: 'Install Insulation', category: 'Insulation', estimatedHours: 1.5 }
        ],
        day2: [
          { name: 'Primer - 2nd Coat', category: 'Painting', estimatedHours: 1.5 },
          { name: 'Insulation', category: 'Insulation', estimatedHours: 1.5 }
        ]
      },
      'Station 4': {
        day1: [
          { name: 'Door', category: 'Fixtures', estimatedHours: 1.5 },
          { name: 'Base', category: 'Finishing', estimatedHours: 1 },
          { name: 'Vanity Install', category: 'Fixtures', estimatedHours: 2 },
          { name: 'Plumbing Trim', category: 'Plumbing', estimatedHours: 2 }
        ],
        day2: [
          { name: 'Electrical Trim', category: 'Electrical', estimatedHours: 2 },
          { name: 'Toilet Install', category: 'Plumbing', estimatedHours: 0.5 }
        ]
      },
      'Station 5': {
        day1: [
          { name: 'Accessories', category: 'Finishing', estimatedHours: 1 },
          { name: 'Mirror', category: 'Fixtures', estimatedHours: 1 },
          { name: 'Threshold', category: 'Finishing', estimatedHours: 0.5 },
          { name: 'Shower Scatter', category: 'Plumbing', estimatedHours: 1 },
          { name: 'All Punch', category: 'QC', estimatedHours: 1 }
        ],
        day2: [
          { name: 'Punch List', category: 'QC', estimatedHours: 2 }
        ]
      }
    };

    // Legacy task templates (kept for backward compatibility)
    this.taskTemplates = [
      { id: 'T001', name: 'Electrical Penetrations', sequence: 1, daysBeforeInspection: 26, estimatedMinutes: 1440, estimatedHours: 24, category: 'Electrical', station: 'Pod-Line 1', assignee: 'Andrew/Enrique' },
      { id: 'T002', name: 'Cut Drywall', sequence: 2, daysBeforeInspection: 25, estimatedMinutes: 90, estimatedHours: 1.5, category: 'Drywall', station: 'Pod-Line 1', assignee: 'Jason/Ivan' },
      { id: 'T003', name: 'Tile Work', sequence: 3, daysBeforeInspection: 24, estimatedMinutes: 120, estimatedHours: 2, category: 'Finishing', station: 'Pod-Line 2', assignee: 'Anthony' },
      { id: 'T004', name: 'Tile Work & Mortar Dry', sequence: 4, daysBeforeInspection: 23, estimatedMinutes: 120, estimatedHours: 2, category: 'Finishing', station: 'Pod-Line 2', assignee: 'Anthony' },
      { id: 'T005', name: 'Waterproof & Assembly', sequence: 5, daysBeforeInspection: 22, estimatedMinutes: 60, estimatedHours: 1, category: 'Structure', station: 'Pod-Line 1', assignee: 'Andrew' },
      { id: 'T006', name: 'Set Wall', sequence: 6, daysBeforeInspection: 21, estimatedMinutes: 360, estimatedHours: 6, category: 'Structure', station: 'Pod-Line 2', assignee: 'Jason/Ivan' },
      { id: 'T007', name: 'Set Vanity', sequence: 7, daysBeforeInspection: 20, estimatedMinutes: 240, estimatedHours: 4, category: 'Fixtures', station: 'Pod-Line 2', assignee: 'Jason/Ivan' },
      { id: 'T008', name: 'Plumbing Rough-In', sequence: 8, daysBeforeInspection: 19, estimatedMinutes: 60, estimatedHours: 1, category: 'Plumbing', station: 'Pod-Line 1', assignee: 'Jason/Ivan' },
      { id: 'T009', name: 'Waterproof Assembly', sequence: 9, daysBeforeInspection: 18, estimatedMinutes: 120, estimatedHours: 2, category: 'Structure', station: 'Pod-Line 1', assignee: 'Andrew' },
      { id: 'T010', name: 'Shower Trim', sequence: 10, daysBeforeInspection: 17, estimatedMinutes: 60, estimatedHours: 1, category: 'Finishing', station: 'Pod-Line 2', assignee: 'Jason/Ivan' },
      { id: 'T011', name: 'Electrical Rough', sequence: 11, daysBeforeInspection: 16, estimatedMinutes: 120, estimatedHours: 2, category: 'Electrical', station: 'Pod-Line 1', assignee: 'Electrician' },
      { id: 'T012', name: 'Plumbing Penetrations QC', sequence: 12, daysBeforeInspection: 15, estimatedMinutes: 30, estimatedHours: 0.5, category: 'QC', station: 'Pod-Line 1', assignee: 'Loren' },
      { id: 'T013', name: 'Caulk Mech 1', sequence: 13, daysBeforeInspection: 14, estimatedMinutes: 30, estimatedHours: 0.5, category: 'Finishing', station: 'Pod-Line 2', assignee: 'Zach' },
      { id: 'T014', name: 'Paint Coats', sequence: 14, daysBeforeInspection: 13, estimatedMinutes: 30, estimatedHours: 0.5, category: 'Finishing', station: 'Pod-Line 3', assignee: 'Everardo/Lisandro' },
      { id: 'T015', name: 'Primer Coat', sequence: 15, daysBeforeInspection: 12, estimatedMinutes: 90, estimatedHours: 1.5, category: 'Finishing', station: 'Pod-Line 3', assignee: 'Everardo' },
      { id: 'T016', name: 'Plumbing Trim', sequence: 16, daysBeforeInspection: 11, estimatedMinutes: 120, estimatedHours: 2, category: 'Plumbing', station: 'Pod-Line 2', assignee: 'Jason/Ivan' },
      { id: 'T017', name: 'Insulation', sequence: 17, daysBeforeInspection: 10, estimatedMinutes: 90, estimatedHours: 1.5, category: 'Insulation', station: 'Pod-Line 2', assignee: 'Insulation' },
      { id: 'T018', name: 'Primer Coat 2', sequence: 18, daysBeforeInspection: 9, estimatedMinutes: 90, estimatedHours: 1.5, category: 'Finishing', station: 'Pod-Line 3', assignee: 'Everardo' },
      { id: 'T019', name: 'Plumbing Penetration Test', sequence: 19, daysBeforeInspection: 8, estimatedMinutes: 30, estimatedHours: 0.5, category: 'QC', station: 'Pod-Line 1', assignee: 'Loren' },
      { id: 'T020', name: 'Set Door', sequence: 20, daysBeforeInspection: 7, estimatedMinutes: 90, estimatedHours: 1.5, category: 'Structure', station: 'Pod-Line 2', assignee: 'Jason/Ivan' },
      { id: 'T021', name: 'Electrical Paint', sequence: 21, daysBeforeInspection: 6, estimatedMinutes: 30, estimatedHours: 0.5, category: 'Electrical', station: 'Pod-Line 1', assignee: 'Electrician/Painter' },
      { id: 'T022', name: 'Set Toilet', sequence: 22, daysBeforeInspection: 5, estimatedMinutes: 30, estimatedHours: 0.5, category: 'Plumbing', station: 'Pod-Line 2', assignee: 'Jason/Ivan' },
      { id: 'T023', name: 'Caulk Mech 2', sequence: 23, daysBeforeInspection: 4, estimatedMinutes: 30, estimatedHours: 0.5, category: 'Finishing', station: 'Pod-Line 2', assignee: 'Zach' },
      { id: 'T024', name: 'Plumbing Fixtures - Vanity', sequence: 24, daysBeforeInspection: 3, estimatedMinutes: 120, estimatedHours: 2, category: 'Plumbing', station: 'Pod-Line 2', assignee: 'Jason/Ivan' },
      { id: 'T025', name: 'Electrical Devices and Plates', sequence: 25, daysBeforeInspection: 2, estimatedMinutes: 120, estimatedHours: 2, category: 'Electrical', station: 'Pod-Line 1', assignee: 'Electrician' },
      { id: 'T026', name: 'Plumbing Accessories', sequence: 26, daysBeforeInspection: 1, estimatedMinutes: 90, estimatedHours: 1.5, category: 'Plumbing', station: 'Pod-Line 2', assignee: 'Jason/Ivan' },
      { id: 'T027', name: 'Final QC', sequence: 27, daysBeforeInspection: 1, estimatedMinutes: 15, estimatedHours: 0.25, category: 'QC', station: 'QC/Misc', assignee: 'Loren' }
    ];

    // Initialize actual team members from your Excel
    this.assignees.add('Andrew/Enrique');
    this.assignees.add('Andrew');
    this.assignees.add('Jason/Ivan');
    this.assignees.add('Anthony');
    this.assignees.add('Electrician');
    this.assignees.add('Electrician/Painter');
    this.assignees.add('Everardo/Lisandro');
    this.assignees.add('Everardo');
    this.assignees.add('Insulation');
    this.assignees.add('Loren');
    this.assignees.add('Zach');

    // Initialize some sample detailed tasks
    this.initializeSampleDetailedTasks();
  }

  initializeOfflineTaskTemplates() {
    // Offline/Pre-Production Tasks
    // These tasks must be completed before a pod can be assigned to Line A or B
    this.offlineTaskTemplates = [
      { id: 'OFF001', name: 'Cut Materials', category: 'Fabrication', estimatedHours: 2, estimatedMinutes: 120, order: 1 },
      { id: 'OFF002', name: 'Bend Materials', category: 'Fabrication', estimatedHours: 1.5, estimatedMinutes: 90, order: 2 },
      { id: 'OFF003', name: '8 Inch Wall Plumbing', category: 'Plumbing', estimatedHours: 3, estimatedMinutes: 180, order: 3 },
      { id: 'OFF004', name: 'Pre-Assembly Frame', category: 'Structure', estimatedHours: 2, estimatedMinutes: 120, order: 4 },
      { id: 'OFF005', name: 'Electrical Pre-Wire', category: 'Electrical', estimatedHours: 1.5, estimatedMinutes: 90, order: 5 },
      { id: 'OFF006', name: 'Material QC Check', category: 'QC', estimatedHours: 0.5, estimatedMinutes: 30, order: 6 }
    ];
  }

  initializeSampleDetailedTasks() {
    // Generate all tasks for all 5 pods automatically
    const pods = ['Pod 1', 'Pod 2', 'Pod 3', 'Pod 4', 'Pod 5'];
    
    pods.forEach(podId => {
      const pod = this.pods.get(podId);
      if (pod) {
        // Generate station-based tasks for this pod (NEW SYSTEM)
        const startDate = pod.startDate || pod.completionDate.clone().subtract(10, 'days');
        this.generateStationTasksForPod(podId, startDate);
      }
    });

    // Update some tasks with realistic progress for demonstration
    // Mark first few tasks of Pod 1 as complete
    const pod1Tasks = Array.from(this.detailedTasks.values()).filter(t => t.podId === 'Pod 1');
    if (pod1Tasks.length > 0) {
      // Complete first 3 tasks
      pod1Tasks[0].status = 'Complete';
      pod1Tasks[0].actualStartDate = pod1Tasks[0].targetDate;
      pod1Tasks[0].actualEndDate = pod1Tasks[0].targetDate;
      pod1Tasks[0].actualHours = pod1Tasks[0].estimatedHours;
      pod1Tasks[0].assignee = 'John Smith';
      
      pod1Tasks[1].status = 'Complete';
      pod1Tasks[1].actualStartDate = pod1Tasks[1].targetDate;
      pod1Tasks[1].actualEndDate = pod1Tasks[1].targetDate;
      pod1Tasks[1].actualHours = pod1Tasks[1].estimatedHours;
      pod1Tasks[1].assignee = 'Mike Johnson';
      
      pod1Tasks[2].status = 'In Progress';
      pod1Tasks[2].actualStartDate = pod1Tasks[2].targetDate;
      pod1Tasks[2].actualHours = 4;
      pod1Tasks[2].assignee = 'Sarah Wilson';
    }

    // Assign workers to Pod 2 tasks
    const pod2Tasks = Array.from(this.detailedTasks.values()).filter(t => t.podId === 'Pod 2');
    if (pod2Tasks.length > 0) {
      pod2Tasks[0].assignee = 'David Brown';
      pod2Tasks[1].assignee = 'Lisa Garcia';
      pod2Tasks[2].assignee = 'Tom Anderson';
    }
  }

  // NEW: Generate station-based tasks for a pod
  generateStationTasksForPod(podId, startDate) {
    const pod = this.pods.get(podId);
    if (!pod) return;

    let currentDate = moment(startDate);
    let taskSequence = 1;

    // Generate tasks for each station (1-5)
    for (let stationNum = 1; stationNum <= 5; stationNum++) {
      const stationKey = `Station ${stationNum}`;
      const stationData = this.stationTasks[stationKey];
      
      if (!stationData) continue;

      // Day 1 tasks
      stationData.day1.forEach((task, index) => {
        const taskId = `${podId}-S${stationNum}D1-${index + 1}`;
        const newTask = {
          id: taskId,
          podId: podId,
          taskName: task.name,
          category: task.category,
          station: stationKey,
          stationDay: 'Day 1',
          sequence: taskSequence++,
          status: 'Pending',
          estimatedHours: task.estimatedHours,
          estimatedMinutes: task.estimatedHours * 60,
          targetDate: currentDate.format('YYYY-MM-DD'),
          assignee: '',
          notes: '',
          // Time tracking fields
          actualStartDate: null,
          actualEndDate: null,
          actualHours: 0,
          actualMinutes: 0,
          timerStarted: null,
          timerRunning: false,
          createdAt: moment().format('YYYY-MM-DD HH:mm:ss'),
          updatedAt: moment().format('YYYY-MM-DD HH:mm:ss')
        };
        this.detailedTasks.set(taskId, newTask);
      });

      // Move to next day for Day 2 tasks
      currentDate = currentDate.clone().add(1, 'day');

      // Day 2 tasks
      stationData.day2.forEach((task, index) => {
        const taskId = `${podId}-S${stationNum}D2-${index + 1}`;
        const newTask = {
          id: taskId,
          podId: podId,
          taskName: task.name,
          category: task.category,
          station: stationKey,
          stationDay: 'Day 2',
          sequence: taskSequence++,
          status: 'Pending',
          estimatedHours: task.estimatedHours,
          estimatedMinutes: task.estimatedHours * 60,
          targetDate: currentDate.format('YYYY-MM-DD'),
          assignee: '',
          notes: '',
          // Time tracking fields
          actualStartDate: null,
          actualEndDate: null,
          actualHours: 0,
          actualMinutes: 0,
          timerStarted: null,
          timerRunning: false,
          createdAt: moment().format('YYYY-MM-DD HH:mm:ss'),
          updatedAt: moment().format('YYYY-MM-DD HH:mm:ss')
        };
        this.detailedTasks.set(taskId, newTask);
      });

      // Move to next day to start next station
      currentDate = currentDate.clone().add(1, 'day');
    }

    console.log(`✅ Generated ${taskSequence - 1} station-based tasks for ${podId}`);
  }

  // Generate offline tasks for a pod
  generateOfflineTasksForPod(podId) {
    const pod = this.pods.get(podId);
    if (!pod) return [];

    const createdTasks = [];
    
    this.offlineTaskTemplates.forEach(template => {
      const taskId = `${podId}-OFFLINE-${template.id}`;
      const newTask = {
        id: taskId,
        podId: podId,
        taskName: template.name,
        category: template.category,
        taskType: 'offline',
        order: template.order,
        status: 'Pending',
        estimatedHours: template.estimatedHours,
        estimatedMinutes: template.estimatedMinutes,
        assignee: '',
        notes: '',
        actualStartDate: null,
        actualEndDate: null,
        actualHours: 0,
        actualMinutes: 0,
        timerStarted: null,
        timerRunning: false,
        createdAt: moment().format('YYYY-MM-DD HH:mm:ss'),
        updatedAt: moment().format('YYYY-MM-DD HH:mm:ss')
      };
      
      this.offlineTasks.set(taskId, newTask);
      createdTasks.push(newTask);
    });

    console.log(`✅ Generated ${createdTasks.length} offline tasks for ${podId}`);
    return createdTasks;
  }

  // Check if all offline tasks are complete for a pod
  areOfflineTasksComplete(podId) {
    const offlineTasks = Array.from(this.offlineTasks.values()).filter(t => t.podId === podId);
    if (offlineTasks.length === 0) return true; // No offline tasks = ready
    return offlineTasks.every(t => t.status === 'Complete');
  }

  // Update offline task
  updateOfflineTask(taskId, updates) {
    const task = this.offlineTasks.get(taskId);
    if (!task) return null;

    const updatedTask = {
      ...task,
      ...updates,
      updatedAt: moment().format('YYYY-MM-DD HH:mm:ss')
    };

    // Stop timer if task is being completed
    if (updates.status === 'Complete' && task.timerRunning) {
      updatedTask.timerRunning = false;
      updatedTask.timerStarted = null;
    }

    this.offlineTasks.set(taskId, updatedTask);
    return updatedTask;
  }

  getDaysSinceStart(date) {
    return moment(date).diff(START_DATE, 'days');
  }

  isEvenDay(date) {
    return this.getDaysSinceStart(date) % 2 === 0;
  }

  canCompleteOnDay(line, date) {
    const isEven = this.isEvenDay(date);
    return (line === 'A' && isEven) || (line === 'B' && !isEven);
  }

  getPodPosition(podId, targetDate) {
    const pod = this.pods.get(podId);
    if (!pod) return null;

    // For inspection-driven scheduling, we'll show a simplified view
    // Pods are either In Progress or Complete based on inspection date
    const targetMoment = moment(targetDate);
    const inspectionDate = pod.inspectionDate;
    const completionDate = pod.completionDate;
    
    let status = 'In Progress';
    let station = 3; // Default to middle station for visualization
    
    if (targetMoment.isAfter(inspectionDate)) {
      status = 'Complete';
      station = 5;
    } else if (targetMoment.isAfter(completionDate)) {
      status = 'Complete';
      station = 5;
    }

    return {
      podId,
      line: pod.line,
      station,
      status,
      inspectionDate: inspectionDate.format('YYYY-MM-DD'),
      completionDate: completionDate.format('YYYY-MM-DD')
    };
  }

  getScheduleMatrix(startDate, endDate) {
    const matrix = [];
    const dates = [];
    
    // Generate date range
    let currentDate = moment(startDate);
    while (currentDate.isSameOrBefore(endDate)) {
      dates.push(currentDate.format('YYYY-MM-DD'));
      currentDate.add(1, 'day');
    }

    // Generate matrix for each line and station
    ['A', 'B'].forEach(line => {
      for (let station = 1; station <= 5; station++) {
        const row = {
          line,
          station,
          dates: {}
        };

        dates.forEach(date => {
          row.dates[date] = { podId: null, status: 'Empty' };
          
          // Check each pod to see if it's at this position on this date
          for (const [podId] of this.pods) {
            const position = this.getPodPosition(podId, date);
            if (position && position.line === line && position.station === station) {
              row.dates[date] = {
                podId: position.podId,
                status: position.status
              };
              break;
            }
          }
        });

        matrix.push(row);
      }
    });

    return { matrix, dates };
  }

  getCompletionTimeline(startDate, endDate) {
    const timeline = [];
    let currentDate = moment(startDate);
    
    while (currentDate.isSameOrBefore(endDate)) {
      const dateStr = currentDate.format('YYYY-MM-DD');
      let completedCount = 0;
      
      // Count pods that complete on this specific date (inspection date)
      for (const [podId, pod] of this.pods) {
        if (pod.inspectionDate && currentDate.isSame(pod.inspectionDate, 'day')) {
          completedCount++;
        }
      }
      
      timeline.push({
        date: dateStr,
        completed: completedCount,
        dayNumber: this.getDaysSinceStart(dateStr)
      });
      
      currentDate.add(1, 'day');
    }
    
    return timeline;
  }

  addPod(podId, line, startDate) {
    this.pods.set(podId, {
      line,
      station: 1,
      startDate: moment(startDate),
      status: 'In Progress'
    });
  }

  addDelay(delay) {
    this.delays.push(delay);
  }

  addTask(task) {
    this.tasks.push(task);
  }

  getDelaysForDate(date) {
    return this.delays.filter(delay => delay.date === date);
  }

  getTasksForDate(date) {
    return this.tasks.filter(task => task.date === date);
  }

  // Detailed task management methods
  addDetailedTask(task) {
    const taskId = `DT${String(this.detailedTasks.size + 1).padStart(3, '0')}`;
    const newTask = {
      id: taskId,
      ...task,
      notes: task.notes || '', // Add notes field
      createdAt: moment().format('YYYY-MM-DD HH:mm:ss'),
      updatedAt: moment().format('YYYY-MM-DD HH:mm:ss')
    };
    this.detailedTasks.set(newTask.id, newTask);
    return newTask;
  }

  updateDetailedTask(taskId, updates) {
    const task = this.detailedTasks.get(taskId);
    if (task) {
      const updatedTask = {
        ...task,
        ...updates,
        updatedAt: moment().format('YYYY-MM-DD HH:mm:ss')
      };
      this.detailedTasks.set(taskId, updatedTask);
      return updatedTask;
    }
    return null;
  }

  deleteDetailedTask(taskId) {
    const task = this.detailedTasks.get(taskId);
    if (task) {
      this.detailedTasks.delete(taskId);
      return task;
    }
    return null;
  }

  getDetailedTasksForPod(podId) {
    return Array.from(this.detailedTasks.values()).filter(task => task.podId === podId);
  }

  getDetailedTasksByStatus(status) {
    return Array.from(this.detailedTasks.values()).filter(task => task.status === status);
  }

  getDetailedTasksByAssignee(assignee) {
    return Array.from(this.detailedTasks.values()).filter(task => task.assignee === assignee);
  }

  getAllDetailedTasks() {
    return Array.from(this.detailedTasks.values());
  }

  getTaskTemplates() {
    return this.taskTemplates;
  }

  getAssignees() {
    return Array.from(this.assignees);
  }

  addAssignee(name) {
    this.assignees.add(name);
    return Array.from(this.assignees);
  }

  createTasksFromTemplate(podId, station, assignee, startDate) {
    const stationTasks = this.taskTemplates.filter(template => template.station === station);
    const createdTasks = [];

    stationTasks.forEach(template => {
      const task = {
        podId,
        taskTemplateId: template.id,
        taskName: template.name,
        assignee,
        station,
        startDate,
        dueDate: startDate,
        actualStartDate: null,
        actualEndDate: null,
        status: 'Pending',
        estimatedHours: template.estimatedHours,
        actualHours: 0,
        category: template.category,
        notes: ''
      };
      createdTasks.push(this.addDetailedTask(task));
    });

    return createdTasks;
  }

  // Generate complete task list for a pod based on inspection date
  generateAllTasksForPod(podId, inspectionDate, defaultAssignee = null) {
    const pod = this.pods.get(podId);
    if (!pod) return [];

    const createdTasks = [];
    const inspectionMoment = moment(inspectionDate);

    // Create all tasks in sequence
    this.taskTemplates.forEach(template => {
      const targetDate = inspectionMoment.clone().subtract(template.daysBeforeInspection, 'days');
      
      const task = {
        podId,
        taskTemplateId: template.id,
        taskName: template.name,
        assignee: defaultAssignee || template.assignee, // Use template assignee if no default provided
        station: template.station,
        targetDate: targetDate.format('YYYY-MM-DD'),
        daysBeforeInspection: template.daysBeforeInspection,
        actualStartDate: null,
        actualEndDate: null,
        status: 'Pending',
        estimatedHours: template.estimatedHours,
        estimatedMinutes: template.estimatedMinutes,
        actualHours: 0,
        actualMinutes: 0,
        category: template.category,
        sequence: template.sequence,
        notes: ''
      };
      
      createdTasks.push(this.addDetailedTask(task));
    });

    return createdTasks;
  }

  // Inspection-driven scheduling methods
  addPodWithInspection(podData) {
    const { id, inspectionDate, daysBeforeInspection, modalId } = podData;
    const completionDate = moment(inspectionDate).subtract(daysBeforeInspection, 'days');
    
    // Calculate start date (10 days before completion for 5 stations × 2 days each)
    const startDate = completionDate.clone().subtract(10, 'days');
    
    // NEW: Pods start in queue (no line or station assigned)
    this.pods.set(id, {
      line: null,  // Not assigned to a line yet
      modalId: modalId || '',
      inspectionDate: moment(inspectionDate),
      completionDate,
      startDate,
      daysBeforeInspection,
      currentStation: null,  // Not assigned to a station yet
      status: 'Queued'  // Status is Queued until manually placed
    });
    
    // Generate station-based tasks for this pod
    this.generateStationTasksForPod(id, startDate);
    
    // Generate offline/pre-production tasks for this pod
    this.generateOfflineTasksForPod(id);
    
    console.log(`✅ Created pod ${id} in queue with station-based tasks and offline tasks`);
    
    return this.pods.get(id);
  }

  updatePodInspectionDate(podId, newInspectionDate, daysBeforeInspection = 5) {
    const pod = this.pods.get(podId);
    if (pod) {
      pod.inspectionDate = moment(newInspectionDate);
      pod.completionDate = moment(newInspectionDate).subtract(daysBeforeInspection, 'days');
      pod.daysBeforeInspection = daysBeforeInspection;
      
      // Update all related tasks' target dates
      this.recalculateTaskTargetDates(podId);
      
      return pod;
    }
    return null;
  }

  recalculateTaskTargetDates(podId) {
    const pod = this.pods.get(podId);
    if (!pod) return;

    const podTasks = Array.from(this.detailedTasks.values()).filter(task => task.podId === podId);
    podTasks.forEach(task => {
      // Recalculate target date based on new completion date
      // This is a simplified calculation - you can make it more sophisticated
      const daysBefore = task.daysBeforeInspection || 10;
      task.targetDate = pod.inspectionDate.clone().subtract(daysBefore, 'days').format('YYYY-MM-DD');
    });
  }

  calculateTargetDate(inspectionDate, daysBeforeInspection) {
    return moment(inspectionDate).subtract(daysBeforeInspection, 'days').format('YYYY-MM-DD');
  }

  // Calculate current station based on completed tasks
  calculateCurrentStation(podId) {
    const podTasks = Array.from(this.detailedTasks.values()).filter(t => t.podId === podId);
    
    // Check each station to see if all tasks are complete
    for (let station = 1; station <= 5; station++) {
      const stationTasks = podTasks.filter(t => t.station === `Station ${station}`);
      const allComplete = stationTasks.length > 0 && stationTasks.every(t => t.status === 'Complete');
      
      if (!allComplete) {
        return station; // Return first incomplete station
      }
    }
    
    return 5; // All stations complete, pod at final station
  }

  // Calculate pod status based on task completion and timeline
  calculatePodStatus(podId) {
    const pod = this.pods.get(podId);
    if (!pod) return 'on-schedule';

    const podTasks = Array.from(this.detailedTasks.values()).filter(t => t.podId === podId);
    const currentStation = pod.currentStation || 1;
    const stationKey = `Station ${currentStation}`;
    
    // Get tasks for current station
    const stationTasks = podTasks.filter(t => t.station === stationKey);
    const day1Tasks = stationTasks.filter(t => t.stationDay === 'Day 1');
    const day2Tasks = stationTasks.filter(t => t.stationDay === 'Day 2');
    
    // If no tasks for this station, return pending
    if (stationTasks.length === 0) {
      return 'on-schedule';
    }
    
    // Check task statuses
    const allDay1Complete = day1Tasks.length > 0 && day1Tasks.every(t => t.status === 'Complete');
    const allDay2Complete = day2Tasks.length > 0 && day2Tasks.every(t => t.status === 'Complete');
    const anyDay1InProgress = day1Tasks.some(t => t.status === 'In Progress');
    const anyDay2InProgress = day2Tasks.some(t => t.status === 'In Progress');
    const allDay1Pending = day1Tasks.length > 0 && day1Tasks.every(t => t.status === 'Pending');
    const allDay2Pending = day2Tasks.length > 0 && day2Tasks.every(t => t.status === 'Pending');
    
    // Get current date and station start date
    const today = moment();
    const stationStartDate = day1Tasks.length > 0 ? moment(day1Tasks[0].targetDate) : today;
    const daysInStation = today.diff(stationStartDate, 'days');
    
    // Status Logic:
    // 1. If Day 1 or Day 2 has tasks in progress -> In Progress (Blue)
    if (anyDay1InProgress || anyDay2InProgress) {
      return 'in-progress';
    }
    
    // 2. If all Day 1 and Day 2 complete -> On Schedule (Green)
    if (allDay1Complete && allDay2Complete) {
      return 'on-schedule';
    }
    
    // 3. If Day 1 not complete and we're on Day 2+ -> Impacted/Delayed (Yellow)
    if (!allDay1Complete && daysInStation >= 1) {
      return 'impacted';
    }
    
    // 4. If Day 2 not complete and we're on Day 3+ (should have moved) -> Behind Schedule (Red)
    if (allDay1Complete && !allDay2Complete && daysInStation >= 2) {
      return 'behind-schedule';
    }
    
    // 5. If all tasks are pending (not started) -> Pending/Waiting (White/Neutral)
    if (allDay1Pending && allDay2Pending) {
      return 'pending';
    }
    
    // Default: Pending (not started yet)
    return 'pending';
  }

  getPodsByInspectionDate() {
    const pods = Array.from(this.pods.entries()).map(([id, pod]) => {
      // NO AUTO-UPDATE: Station is only changed via manual drag-drop
      // const currentStation = this.calculateCurrentStation(id);
      // pod.currentStation = currentStation;
      
      // Calculate pod status
      const podStatus = this.calculatePodStatus(id);
      
      return {
        id,
        ...pod,
        inspectionDate: pod.inspectionDate.format('YYYY-MM-DD'),
        completionDate: pod.completionDate.format('YYYY-MM-DD'),
        startDate: pod.startDate ? pod.startDate.format('YYYY-MM-DD') : null,
        podStatus: podStatus
      };
    });
    
    return pods.sort((a, b) => moment(a.inspectionDate).diff(moment(b.inspectionDate)));
  }

  getTasksNearDeadline(days = 7) {
    const cutoffDate = moment().add(days, 'days');
    return Array.from(this.detailedTasks.values()).filter(task => {
      return moment(task.targetDate).isSameOrBefore(cutoffDate) && task.status !== 'Complete';
    });
  }
}

// Initialize scheduler
const scheduler = new PodScheduler();

// ============================================
// DATA PERSISTENCE FUNCTIONS
// ============================================

// Ensure data directories exist
function ensureDataDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

// Convert Map to plain object for JSON serialization
function serializeData() {
  return {
    pods: Array.from(scheduler.pods.entries()).map(([id, pod]) => ({
      id,
      ...pod,
      inspectionDate: pod.inspectionDate.format('YYYY-MM-DD'),
      completionDate: pod.completionDate.format('YYYY-MM-DD'),
      startDate: pod.startDate.format('YYYY-MM-DD')
    })),
    detailedTasks: Array.from(scheduler.detailedTasks.entries()).map(([id, task]) => ({
      id,
      ...task,
      targetDate: task.targetDate ? moment(task.targetDate).format('YYYY-MM-DD') : null,
      actualStartDate: task.actualStartDate || null,
      actualEndDate: task.actualEndDate || null
    })),
    nextLine: scheduler.nextLine,
    timestamp: new Date().toISOString()
  };
}

// Save data to JSON file
function saveData() {
  try {
    ensureDataDirectories();
    
    const data = serializeData();
    const jsonData = JSON.stringify(data, null, 2);
    
    // Create backup if file exists
    if (fs.existsSync(DATA_FILE)) {
      createBackup();
    }
    
    // Write new data
    fs.writeFileSync(DATA_FILE, jsonData, 'utf8');
    console.log(`✅ Data saved successfully at ${new Date().toLocaleTimeString()}`);
    
    return true;
  } catch (error) {
    console.error('❌ Error saving data:', error);
    return false;
  }
}

// Create backup of current data file
function createBackup() {
  try {
    const timestamp = moment().format('YYYY-MM-DD_HH-mm-ss');
    const backupFile = path.join(BACKUP_DIR, `pods-data-${timestamp}.json`);
    
    fs.copyFileSync(DATA_FILE, backupFile);
    
    // Clean old backups (keep only last MAX_BACKUPS)
    const backups = fs.readdirSync(BACKUP_DIR)
      .filter(f => f.startsWith('pods-data-'))
      .sort()
      .reverse();
    
    if (backups.length > MAX_BACKUPS) {
      backups.slice(MAX_BACKUPS).forEach(backup => {
        fs.unlinkSync(path.join(BACKUP_DIR, backup));
      });
    }
  } catch (error) {
    console.error('⚠️ Error creating backup:', error);
  }
}

// Load data from JSON file
function loadData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      console.log('📝 No existing data file found. Starting with default data.');
      return false;
    }
    
    const jsonData = fs.readFileSync(DATA_FILE, 'utf8');
    const data = JSON.parse(jsonData);
    
    // Clear existing data
    scheduler.pods.clear();
    scheduler.detailedTasks.clear();
    
    // Load pods
    data.pods.forEach(pod => {
      scheduler.pods.set(pod.id, {
        line: pod.line,
        inspectionDate: moment(pod.inspectionDate),
        completionDate: moment(pod.completionDate),
        daysBeforeInspection: pod.daysBeforeInspection,
        currentStation: pod.currentStation,
        startDate: moment(pod.startDate),
        status: pod.status,
        modalId: pod.modalId || null
      });
    });
    
    // Load tasks
    data.detailedTasks.forEach(task => {
      scheduler.detailedTasks.set(task.id, {
        ...task,
        targetDate: task.targetDate ? moment(task.targetDate) : null,
        actualStartDate: task.actualStartDate || null,
        actualEndDate: task.actualEndDate || null
      });
    });
    
    // Load next line
    scheduler.nextLine = data.nextLine || 'B';
    
    console.log(`✅ Data loaded successfully: ${data.pods.length} pods, ${data.detailedTasks.length} tasks`);
    console.log(`   Last saved: ${moment(data.timestamp).fromNow()}`);
    
    return true;
  } catch (error) {
    console.error('❌ Error loading data:', error);
    console.log('📝 Starting with default data.');
    return false;
  }
}

// Auto-save wrapper - call this after any data modification
function autoSave() {
  saveData();
}

// ============================================
// SETTINGS PERSISTENCE FUNCTIONS
// ============================================

// Save settings to JSON file
function saveSettings() {
  try {
    ensureDataDirectories();
    const jsonData = JSON.stringify(appSettings, null, 2);
    fs.writeFileSync(SETTINGS_FILE, jsonData, 'utf8');
    console.log(`⚙️ Settings saved successfully`);
    return true;
  } catch (error) {
    console.error('❌ Error saving settings:', error);
    return false;
  }
}

// Load settings from JSON file
function loadSettings() {
  try {
    if (!fs.existsSync(SETTINGS_FILE)) {
      console.log('⚙️ No settings file found. Using defaults.');
      // Initialize with default task templates
      appSettings.taskTemplates = scheduler.taskTemplates.map((t, index) => ({
        sequence: t.sequence,
        name: t.name,
        assignee: t.assignee,
        estimatedMinutes: t.estimatedMinutes,
        daysFromCompletion: t.daysBeforeInspection
      }));
      saveSettings();
      return false;
    }
    
    const jsonData = fs.readFileSync(SETTINGS_FILE, 'utf8');
    const loadedSettings = JSON.parse(jsonData);
    
    // Merge with defaults (in case new settings were added)
    appSettings = { ...appSettings, ...loadedSettings };
    
    // Update scheduler task templates if they exist in settings
    if (appSettings.taskTemplates && appSettings.taskTemplates.length > 0) {
      scheduler.taskTemplates = appSettings.taskTemplates.map((t, index) => ({
        id: `T${String(index + 1).padStart(3, '0')}`,
        name: t.name,
        sequence: t.sequence,
        daysBeforeInspection: t.daysFromCompletion,
        estimatedMinutes: t.estimatedMinutes,
        estimatedHours: t.estimatedMinutes / 60,
        category: 'Custom',
        station: 'Pod-Line 1',
        assignee: t.assignee
      }));
    }
    
    console.log(`⚙️ Settings loaded successfully`);
    return true;
  } catch (error) {
    console.error('❌ Error loading settings:', error);
    console.log('⚙️ Using default settings.');
    return false;
  }
}

// Load data and settings on server startup
ensureDataDirectories();
loadData();
loadSettings();

// Legacy Routes (kept for backwards compatibility but not actively used)
// These can be removed in future versions

// app.get('/api/schedule', ...) - Removed: Not needed for inspection-driven workflow
// app.get('/api/timeline', ...) - Removed: Not needed for inspection-driven workflow  
// app.get('/api/delays/:date', ...) - Removed: Not using delays tracking
// app.get('/api/tasks/:date', ...) - Removed: Using detailed tasks instead
// app.post('/api/upload-excel', ...) - Removed: Direct task entry preferred

app.get('/api/info', (req, res) => {
  res.json({
    startDate: START_DATE.format('YYYY-MM-DD'),
    totalPods: scheduler.pods.size,
    totalDelays: scheduler.delays.length,
    totalTasks: scheduler.tasks.length,
    totalDetailedTasks: scheduler.detailedTasks.size,
    totalAssignees: scheduler.assignees.size
  });
});

// ============================================
// ANALYTICS & DASHBOARD API ENDPOINTS
// ============================================

// Get dashboard analytics
app.get('/api/analytics/dashboard', (req, res) => {
  try {
    const allPods = Array.from(scheduler.pods.values());
    const allTasks = Array.from(scheduler.detailedTasks.values());
    
    // Pod statistics
    const podsByStatus = {
      active: allPods.filter(p => p.status === 'Active').length,
      completed: allPods.filter(p => p.status === 'Complete').length,
      total: allPods.length
    };
    
    // Task statistics
    const tasksByStatus = {
      pending: allTasks.filter(t => t.status === 'Pending').length,
      inProgress: allTasks.filter(t => t.status === 'In Progress').length,
      complete: allTasks.filter(t => t.status === 'Complete').length,
      total: allTasks.length
    };
    
    // Completion rate
    const completionRate = tasksByStatus.total > 0 
      ? ((tasksByStatus.complete / tasksByStatus.total) * 100).toFixed(1)
      : 0;
    
    // Tasks by station (with Day 1/Day 2 breakdown)
    const tasksByStation = {};
    allTasks.forEach(task => {
      const station = task.station || 'Unknown';
      if (!tasksByStation[station]) {
        tasksByStation[station] = { 
          pending: 0, 
          inProgress: 0, 
          complete: 0, 
          total: 0,
          day1: { pending: 0, inProgress: 0, complete: 0, total: 0 },
          day2: { pending: 0, inProgress: 0, complete: 0, total: 0 }
        };
      }
      
      const statusKey = task.status === 'In Progress' ? 'inProgress' : task.status.toLowerCase();
      tasksByStation[station][statusKey] += 1;
      tasksByStation[station].total += 1;
      
      // Track by day
      if (task.stationDay === 'Day 1') {
        tasksByStation[station].day1[statusKey] += 1;
        tasksByStation[station].day1.total += 1;
      } else if (task.stationDay === 'Day 2') {
        tasksByStation[station].day2[statusKey] += 1;
        tasksByStation[station].day2.total += 1;
      }
    });
    
    // Tasks by assignee
    const tasksByAssignee = {};
    allTasks.forEach(task => {
      if (task.assignee) {
        if (!tasksByAssignee[task.assignee]) {
          tasksByAssignee[task.assignee] = { pending: 0, inProgress: 0, complete: 0, total: 0 };
        }
        tasksByAssignee[task.assignee][task.status === 'In Progress' ? 'inProgress' : task.status.toLowerCase()] += 1;
        tasksByAssignee[task.assignee].total += 1;
      }
    });
    
    // Upcoming inspections (next 7 days)
    const upcomingInspections = allPods
      .filter(p => {
        const daysUntil = moment(p.inspectionDate).diff(moment(), 'days');
        return daysUntil >= 0 && daysUntil <= 7;
      })
      .map(p => ({
        id: p.id,
        inspectionDate: p.inspectionDate,
        daysUntil: moment(p.inspectionDate).diff(moment(), 'days'),
        status: p.status
      }))
      .sort((a, b) => a.daysUntil - b.daysUntil);
    
    // Overdue tasks
    const overdueTasks = allTasks.filter(task => {
      if (task.status === 'Complete') return false;
      return moment(task.targetDate).isBefore(moment(), 'day');
    }).length;
    
    res.json({
      pods: podsByStatus,
      tasks: tasksByStatus,
      completionRate,
      tasksByStation,
      tasksByAssignee,
      upcomingInspections,
      overdueTasks,
      timestamp: moment().format('YYYY-MM-DD HH:mm:ss')
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get analytics', details: error.message });
  }
});

// Get production trends (last 30 days)
app.get('/api/analytics/trends', (req, res) => {
  try {
    const allTasks = Array.from(scheduler.detailedTasks.values());
    const days = 30;
    const trends = [];
    
    for (let i = days - 1; i >= 0; i--) {
      const date = moment().subtract(i, 'days').format('YYYY-MM-DD');
      const tasksCompletedOnDate = allTasks.filter(t => 
        t.actualEndDate && moment(t.actualEndDate).format('YYYY-MM-DD') === date
      ).length;
      
      trends.push({
        date,
        tasksCompleted: tasksCompletedOnDate
      });
    }
    
    res.json(trends);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get trends', details: error.message });
  }
});

// Get bottleneck analysis
app.get('/api/analytics/bottlenecks', (req, res) => {
  try {
    const allTasks = Array.from(scheduler.detailedTasks.values());
    
    // Calculate average completion time by station
    const stationMetrics = {};
    
    allTasks.forEach(task => {
      if (task.status === 'Complete' && task.actualStartDate && task.actualEndDate) {
        const station = task.station || 'Unknown';
        const duration = moment(task.actualEndDate).diff(moment(task.actualStartDate), 'hours');
        
        if (!stationMetrics[station]) {
          stationMetrics[station] = {
            totalTasks: 0,
            completedTasks: 0,
            totalDuration: 0,
            avgDuration: 0,
            pendingTasks: 0,
            inProgressTasks: 0
          };
        }
        
        stationMetrics[station].completedTasks += 1;
        stationMetrics[station].totalDuration += duration;
      }
      
      const station = task.station || 'Unknown';
      if (!stationMetrics[station]) {
        stationMetrics[station] = {
          totalTasks: 0,
          completedTasks: 0,
          totalDuration: 0,
          avgDuration: 0,
          pendingTasks: 0,
          inProgressTasks: 0
        };
      }
      
      stationMetrics[station].totalTasks += 1;
      if (task.status === 'Pending') stationMetrics[station].pendingTasks += 1;
      if (task.status === 'In Progress') stationMetrics[station].inProgressTasks += 1;
    });
    
    // Calculate averages and identify bottlenecks
    Object.keys(stationMetrics).forEach(station => {
      const metrics = stationMetrics[station];
      if (metrics.completedTasks > 0) {
        metrics.avgDuration = (metrics.totalDuration / metrics.completedTasks).toFixed(1);
      }
      metrics.completionRate = metrics.totalTasks > 0 
        ? ((metrics.completedTasks / metrics.totalTasks) * 100).toFixed(1)
        : 0;
    });
    
    res.json(stationMetrics);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get bottlenecks', details: error.message });
  }
});

// Pod Management API Endpoints (Inspection-driven)

// Search pods by ID or Modal ID (MUST be before /api/pods to avoid route conflict)
app.get('/api/pods/search', (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query) {
      return res.json([]);
    }
    
    const searchTerm = query.toLowerCase();
    const allPods = scheduler.getPodsByInspectionDate();
    
    const results = allPods.filter(pod => {
      const podIdMatch = pod.id.toLowerCase().includes(searchTerm);
      const modalIdMatch = pod.modalId && pod.modalId.toLowerCase().includes(searchTerm);
      return podIdMatch || modalIdMatch;
    });
    
    res.json(results);
  } catch (error) {
    res.status(400).json({ error: 'Search failed', details: error.message });
  }
});

// Get all pods with inspection dates
app.get('/api/pods', (req, res) => {
  const pods = scheduler.getPodsByInspectionDate();
  res.json(pods);
});

// Add new pod with inspection date
app.post('/api/pods/inspection', (req, res) => {
  try {
    const pod = scheduler.addPodWithInspection(req.body);
    res.json({ success: true, pod });
  } catch (error) {
    res.status(400).json({ error: 'Failed to add pod', details: error.message });
  }
});

// Update pod (general endpoint for any pod updates)
app.put('/api/pods/:podId', (req, res) => {
  try {
    const { podId } = req.params;
    const updates = req.body;
    
    const pod = scheduler.pods.get(podId);
    if (!pod) {
      return res.status(404).json({ error: 'Pod not found' });
    }
    
    // Update inspection date if provided
    if (updates.inspectionDate) {
      const newInspectionDate = moment(updates.inspectionDate);
      pod.inspectionDate = newInspectionDate;
      
      // Recalculate completion date (5 days before inspection)
      pod.completionDate = newInspectionDate.clone().subtract(5, 'days');
      
      // Update all task target dates for this pod
      scheduler.recalculateTaskTargetDates(podId);
    }
    
    // Update other fields if provided
    if (updates.status) pod.status = updates.status;
    if (updates.currentStation) pod.currentStation = updates.currentStation;
    if (updates.modalId !== undefined) pod.modalId = updates.modalId;
    
    scheduler.pods.set(podId, pod);
    autoSave();
    
    res.json({ 
      success: true, 
      pod: {
        id: podId,
        ...pod,
        inspectionDate: pod.inspectionDate.format('YYYY-MM-DD'),
        completionDate: pod.completionDate.format('YYYY-MM-DD'),
        startDate: pod.startDate.format('YYYY-MM-DD')
      }
    });
  } catch (error) {
    res.status(400).json({ error: 'Failed to update pod', details: error.message });
  }
});

// Update pod inspection date (legacy endpoint - kept for compatibility)
app.put('/api/pods/:podId/inspection', (req, res) => {
  try {
    const { inspectionDate, daysBeforeInspection } = req.body;
    const updatedPod = scheduler.updatePodInspectionDate(req.params.podId, inspectionDate, daysBeforeInspection);
    
    if (updatedPod) {
      autoSave();
      res.json({ success: true, pod: updatedPod });
    } else {
      res.status(404).json({ error: 'Pod not found' });
    }
  } catch (error) {
    res.status(400).json({ error: 'Failed to update pod', details: error.message });
  }
});

// Get tasks near deadline
app.get('/api/tasks/deadline/:days?', (req, res) => {
  const days = parseInt(req.params.days) || 7;
  const tasks = scheduler.getTasksNearDeadline(days);
  res.json(tasks);
});

// Calculate target date
app.post('/api/calculate-target-date', (req, res) => {
  try {
    const { inspectionDate, daysBeforeInspection } = req.body;
    const targetDate = scheduler.calculateTargetDate(inspectionDate, daysBeforeInspection);
    res.json({ targetDate });
  } catch (error) {
    res.status(400).json({ error: 'Failed to calculate target date', details: error.message });
  }
});

// Detailed Task Management API Endpoints

// Get all detailed tasks with optional filtering
app.get('/api/detailed-tasks', (req, res) => {
  const { podId, status, assignee, station, category } = req.query;
  let tasks = scheduler.getAllDetailedTasks();

  if (podId) tasks = tasks.filter(task => task.podId === podId);
  if (status) tasks = tasks.filter(task => task.status === status);
  if (assignee) tasks = tasks.filter(task => task.assignee === assignee);
  if (station) tasks = tasks.filter(task => task.station == station);
  if (category) tasks = tasks.filter(task => task.category === category);

  res.json(tasks);
});

// Get detailed tasks for a specific pod
app.get('/api/detailed-tasks/pod/:podId', (req, res) => {
  const tasks = scheduler.getDetailedTasksForPod(req.params.podId);
  res.json(tasks);
});

// Get detailed tasks by status
app.get('/api/detailed-tasks/status/:status', (req, res) => {
  const tasks = scheduler.getDetailedTasksByStatus(req.params.status);
  res.json(tasks);
});

// Get detailed tasks by assignee
app.get('/api/detailed-tasks/assignee/:assignee', (req, res) => {
  const tasks = scheduler.getDetailedTasksByAssignee(req.params.assignee);
  res.json(tasks);
});

// Create a new detailed task
app.post('/api/detailed-tasks', (req, res) => {
  try {
    const task = scheduler.addDetailedTask(req.body);
    autoSave(); // Save after task creation
    res.json({ success: true, task });
  } catch (error) {
    res.status(400).json({ error: 'Failed to create task', details: error.message });
  }
});

// Update a detailed task
app.put('/api/detailed-tasks/:taskId', (req, res) => {
  try {
    const updatedTask = scheduler.updateDetailedTask(req.params.taskId, req.body);
    if (updatedTask) {
      autoSave(); // Save after task update
      res.json({ success: true, task: updatedTask });
    } else {
      res.status(404).json({ error: 'Task not found' });
    }
  } catch (error) {
    res.status(400).json({ error: 'Failed to update task', details: error.message });
  }
});

// Delete a detailed task
app.delete('/api/detailed-tasks/:taskId', (req, res) => {
  try {
    const deletedTask = scheduler.deleteDetailedTask(req.params.taskId);
    if (deletedTask) {
      autoSave(); // Save after task deletion
      res.json({ success: true, message: 'Task deleted successfully' });
    } else {
      res.status(404).json({ error: 'Task not found' });
    }
  } catch (error) {
    res.status(400).json({ error: 'Failed to delete task', details: error.message });
  }
});

// Get task templates
app.get('/api/task-templates', (req, res) => {
  res.json(scheduler.getTaskTemplates());
});

// Get assignees
app.get('/api/assignees', (req, res) => {
  res.json(scheduler.getAssignees());
});

// Add new assignee
app.post('/api/assignees', (req, res) => {
  try {
    const { name } = req.body;
    const assignees = scheduler.addAssignee(name);
    res.json({ success: true, assignees });
  } catch (error) {
    res.status(400).json({ error: 'Failed to add assignee', details: error.message });
  }
});

// Create tasks from template for a pod/station
app.post('/api/detailed-tasks/from-template', (req, res) => {
  try {
    const { podId, station, assignee, startDate } = req.body;
    const tasks = scheduler.createTasksFromTemplate(podId, station, assignee, startDate);
    res.json({ success: true, tasks });
  } catch (error) {
    res.status(400).json({ error: 'Failed to create tasks from template', details: error.message });
  }
});

// Generate station-based tasks for a pod (NEW SYSTEM)
app.post('/api/detailed-tasks/generate-for-pod', (req, res) => {
  try {
    const { podId, startDate } = req.body;
    const pod = scheduler.pods.get(podId);
    
    if (!pod) {
      return res.status(404).json({ error: 'Pod not found' });
    }
    
    // Use provided start date or calculate from completion date
    const taskStartDate = startDate || pod.completionDate.clone().subtract(10, 'days');
    
    scheduler.generateStationTasksForPod(podId, taskStartDate);
    
    const tasks = Array.from(scheduler.detailedTasks.values()).filter(t => t.podId === podId);
    res.json({ success: true, tasks, count: tasks.length });
  } catch (error) {
    res.status(400).json({ error: 'Failed to generate tasks for pod', details: error.message });
  }
});

// Bulk update task status
app.post('/api/detailed-tasks/bulk-update', (req, res) => {
  try {
    const { taskIds, updates } = req.body;
    const updatedTasks = [];
    
    taskIds.forEach(taskId => {
      const updated = scheduler.updateDetailedTask(taskId, updates);
      if (updated) updatedTasks.push(updated);
    });
    
    res.json({ success: true, updatedTasks });
  } catch (error) {
    res.status(400).json({ error: 'Failed to bulk update tasks', details: error.message });
  }
});

// Time Tracking API Endpoints

// Start timer for a task
app.post('/api/detailed-tasks/:taskId/start-timer', (req, res) => {
  try {
    const { taskId } = req.params;
    const task = scheduler.detailedTasks.get(taskId);
    
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    // Start timer
    task.timerStarted = moment().format('YYYY-MM-DD HH:mm:ss');
    task.timerRunning = true;
    
    // If first time starting, set actualStartDate
    if (!task.actualStartDate) {
      task.actualStartDate = moment().format('YYYY-MM-DD HH:mm:ss');
    }
    
    // Update status to In Progress if pending
    if (task.status === 'Pending') {
      task.status = 'In Progress';
    }
    
    task.updatedAt = moment().format('YYYY-MM-DD HH:mm:ss');
    scheduler.detailedTasks.set(taskId, task);
    autoSave();
    
    res.json({ success: true, task });
  } catch (error) {
    res.status(400).json({ error: 'Failed to start timer', details: error.message });
  }
});

// Stop timer for a task
app.post('/api/detailed-tasks/:taskId/stop-timer', (req, res) => {
  try {
    const { taskId } = req.params;
    const task = scheduler.detailedTasks.get(taskId);
    
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    if (!task.timerRunning) {
      return res.status(400).json({ error: 'Timer is not running' });
    }
    
    // Calculate elapsed time
    const startTime = moment(task.timerStarted);
    const endTime = moment();
    const elapsedMinutes = endTime.diff(startTime, 'minutes');
    
    // Add to actual time (convert to total minutes first)
    const totalMinutes = (task.actualHours || 0) * 60 + (task.actualMinutes || 0) + elapsedMinutes;
    task.actualHours = Math.floor(totalMinutes / 60);
    task.actualMinutes = totalMinutes % 60;
    
    // Stop timer
    task.timerRunning = false;
    task.timerStarted = null;
    task.updatedAt = moment().format('YYYY-MM-DD HH:mm:ss');
    
    scheduler.detailedTasks.set(taskId, task);
    autoSave();
    
    res.json({ success: true, task, elapsedMinutes });
  } catch (error) {
    res.status(400).json({ error: 'Failed to stop timer', details: error.message });
  }
});

// Manually set actual time for a task
app.post('/api/detailed-tasks/:taskId/set-time', (req, res) => {
  try {
    const { taskId } = req.params;
    const { hours, minutes } = req.body;
    const task = scheduler.detailedTasks.get(taskId);
    
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    task.actualHours = parseInt(hours) || 0;
    task.actualMinutes = parseInt(minutes) || 0;
    task.updatedAt = moment().format('YYYY-MM-DD HH:mm:ss');
    
    scheduler.detailedTasks.set(taskId, task);
    autoSave();
    
    res.json({ success: true, task });
  } catch (error) {
    res.status(400).json({ error: 'Failed to set time', details: error.message });
  }
});

// Reset actual time for a task
app.post('/api/detailed-tasks/:taskId/reset-time', (req, res) => {
  try {
    const { taskId } = req.params;
    const task = scheduler.detailedTasks.get(taskId);
    
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    task.actualHours = 0;
    task.actualMinutes = 0;
    task.timerRunning = false;
    task.timerStarted = null;
    task.updatedAt = moment().format('YYYY-MM-DD HH:mm:ss');
    
    scheduler.detailedTasks.set(taskId, task);
    autoSave();
    
    res.json({ success: true, task });
  } catch (error) {
    res.status(400).json({ error: 'Failed to reset time', details: error.message });
  }
});

// Get time tracking summary
app.get('/api/time-tracking/summary', (req, res) => {
  try {
    const allTasks = Array.from(scheduler.detailedTasks.values());
    
    // Calculate totals
    const totalEstimatedMinutes = allTasks.reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0);
    const totalActualMinutes = allTasks.reduce((sum, t) => {
      const mins = (t.actualHours || 0) * 60 + (t.actualMinutes || 0);
      return sum + mins;
    }, 0);
    
    // By station
    const byStation = {};
    allTasks.forEach(task => {
      const station = task.station || 'Unknown';
      if (!byStation[station]) {
        byStation[station] = {
          estimatedMinutes: 0,
          actualMinutes: 0,
          taskCount: 0,
          completedCount: 0
        };
      }
      byStation[station].estimatedMinutes += task.estimatedMinutes || 0;
      byStation[station].actualMinutes += (task.actualHours || 0) * 60 + (task.actualMinutes || 0);
      byStation[station].taskCount++;
      if (task.status === 'Complete') byStation[station].completedCount++;
    });
    
    // By worker
    const byWorker = {};
    allTasks.forEach(task => {
      if (task.assignee) {
        if (!byWorker[task.assignee]) {
          byWorker[task.assignee] = {
            estimatedMinutes: 0,
            actualMinutes: 0,
            taskCount: 0,
            completedCount: 0
          };
        }
        byWorker[task.assignee].estimatedMinutes += task.estimatedMinutes || 0;
        byWorker[task.assignee].actualMinutes += (task.actualHours || 0) * 60 + (task.actualMinutes || 0);
        byWorker[task.assignee].taskCount++;
        if (task.status === 'Complete') byWorker[task.assignee].completedCount++;
      }
    });
    
    res.json({
      success: true,
      summary: {
        totalEstimatedHours: (totalEstimatedMinutes / 60).toFixed(2),
        totalActualHours: (totalActualMinutes / 60).toFixed(2),
        variance: ((totalActualMinutes - totalEstimatedMinutes) / 60).toFixed(2),
        variancePercent: totalEstimatedMinutes > 0 
          ? (((totalActualMinutes - totalEstimatedMinutes) / totalEstimatedMinutes) * 100).toFixed(1)
          : 0,
        byStation,
        byWorker
      }
    });
  } catch (error) {
    res.status(400).json({ error: 'Failed to get time tracking summary', details: error.message });
  }
});

// Offline Tasks API Endpoints

// Get all offline tasks
app.get('/api/offline-tasks', (req, res) => {
  try {
    const tasks = Array.from(scheduler.offlineTasks.values());
    res.json({ success: true, tasks, count: tasks.length });
  } catch (error) {
    res.status(400).json({ error: 'Failed to get offline tasks', details: error.message });
  }
});

// Get offline tasks for a specific pod
app.get('/api/offline-tasks/pod/:podId', (req, res) => {
  try {
    const { podId } = req.params;
    const tasks = Array.from(scheduler.offlineTasks.values()).filter(t => t.podId === podId);
    const allComplete = scheduler.areOfflineTasksComplete(podId);
    const completedCount = tasks.filter(t => t.status === 'Complete').length;
    
    res.json({ 
      success: true, 
      tasks, 
      count: tasks.length,
      completedCount,
      allComplete,
      readyForProduction: allComplete
    });
  } catch (error) {
    res.status(400).json({ error: 'Failed to get offline tasks for pod', details: error.message });
  }
});

// Generate offline tasks for a pod
app.post('/api/offline-tasks/generate/:podId', (req, res) => {
  try {
    const { podId } = req.params;
    const pod = scheduler.pods.get(podId);
    
    if (!pod) {
      return res.status(404).json({ error: 'Pod not found' });
    }
    
    const tasks = scheduler.generateOfflineTasksForPod(podId);
    autoSave();
    
    res.json({ success: true, tasks, count: tasks.length });
  } catch (error) {
    res.status(400).json({ error: 'Failed to generate offline tasks', details: error.message });
  }
});

// Get offline task templates (MUST be before /:taskId route)
app.get('/api/offline-tasks/templates', (req, res) => {
  try {
    res.json({ success: true, templates: scheduler.offlineTaskTemplates });
  } catch (error) {
    res.status(400).json({ error: 'Failed to get offline task templates', details: error.message });
  }
});

// Update offline task templates (MUST be before /:taskId route)
app.put('/api/offline-tasks/templates', (req, res) => {
  try {
    console.log('📝 Received offline task templates update request');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    
    const { templates } = req.body;
    
    if (!templates) {
      console.error('❌ No templates in request body');
      return res.status(400).json({ error: 'No templates provided in request body' });
    }
    
    if (!Array.isArray(templates)) {
      console.error('❌ Templates is not an array:', typeof templates);
      return res.status(400).json({ error: 'Templates must be an array' });
    }
    
    console.log(`✅ Received ${templates.length} templates`);
    
    // Validate templates
    templates.forEach((template, index) => {
      if (!template.name || !template.category) {
        console.error(`❌ Template at index ${index} is invalid:`, template);
        throw new Error(`Template at index ${index} is missing required fields (name or category)`);
      }
    });
    
    // Update templates
    scheduler.offlineTaskTemplates = templates.map((template, index) => ({
      id: template.id || `OFF${String(index + 1).padStart(3, '0')}`,
      name: template.name,
      category: template.category,
      estimatedHours: parseFloat(template.estimatedHours) || 0,
      estimatedMinutes: (parseFloat(template.estimatedHours) || 0) * 60,
      order: template.order || index + 1
    }));
    
    console.log('✅ Templates updated successfully');
    
    // Save to settings file
    autoSave();
    
    res.json({ 
      success: true, 
      templates: scheduler.offlineTaskTemplates,
      message: 'Offline task templates updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating offline task templates:', error.message);
    res.status(400).json({ error: 'Failed to update offline task templates', details: error.message });
  }
});

// Update an offline task
app.put('/api/offline-tasks/:taskId', (req, res) => {
  try {
    const { taskId } = req.params;
    const updates = req.body;
    
    const updatedTask = scheduler.updateOfflineTask(taskId, updates);
    
    if (!updatedTask) {
      return res.status(404).json({ error: 'Offline task not found' });
    }
    
    autoSave();
    res.json({ success: true, task: updatedTask });
  } catch (error) {
    res.status(400).json({ error: 'Failed to update offline task', details: error.message });
  }
});

// Start timer for offline task
app.post('/api/offline-tasks/:taskId/start-timer', (req, res) => {
  try {
    const { taskId } = req.params;
    const task = scheduler.offlineTasks.get(taskId);
    
    if (!task) {
      return res.status(404).json({ error: 'Offline task not found' });
    }
    
    task.timerStarted = moment().format('YYYY-MM-DD HH:mm:ss');
    task.timerRunning = true;
    
    if (!task.actualStartDate) {
      task.actualStartDate = moment().format('YYYY-MM-DD HH:mm:ss');
    }
    
    if (task.status === 'Pending') {
      task.status = 'In Progress';
    }
    
    task.updatedAt = moment().format('YYYY-MM-DD HH:mm:ss');
    scheduler.offlineTasks.set(taskId, task);
    autoSave();
    
    res.json({ success: true, task });
  } catch (error) {
    res.status(400).json({ error: 'Failed to start timer', details: error.message });
  }
});

// Stop timer for offline task
app.post('/api/offline-tasks/:taskId/stop-timer', (req, res) => {
  try {
    const { taskId } = req.params;
    const task = scheduler.offlineTasks.get(taskId);
    
    if (!task) {
      return res.status(404).json({ error: 'Offline task not found' });
    }
    
    if (!task.timerRunning) {
      return res.status(400).json({ error: 'Timer is not running' });
    }
    
    const startTime = moment(task.timerStarted);
    const endTime = moment();
    const elapsedMinutes = endTime.diff(startTime, 'minutes');
    
    const totalMinutes = (task.actualHours || 0) * 60 + (task.actualMinutes || 0) + elapsedMinutes;
    task.actualHours = Math.floor(totalMinutes / 60);
    task.actualMinutes = totalMinutes % 60;
    
    task.timerRunning = false;
    task.timerStarted = null;
    task.updatedAt = moment().format('YYYY-MM-DD HH:mm:ss');
    
    scheduler.offlineTasks.set(taskId, task);
    autoSave();
    
    res.json({ success: true, task, elapsedMinutes });
  } catch (error) {
    res.status(400).json({ error: 'Failed to stop timer', details: error.message });
  }
});

// Enhanced Dashboard Analytics API

// Get comprehensive dashboard analytics
app.get('/api/analytics/dashboard', (req, res) => {
  try {
    const allTasks = Array.from(scheduler.detailedTasks.values());
    const allPods = Array.from(scheduler.pods.entries());
    const today = moment();
    
    // Pod Statistics
    const podStats = {
      total: allPods.length,
      queued: allPods.filter(([_, p]) => p.status === 'Queued').length,
      inProgress: allPods.filter(([_, p]) => p.status === 'In Progress').length,
      complete: allPods.filter(([_, p]) => p.status === 'Complete').length,
      impacted: 0,
      behindSchedule: 0,
      onSchedule: 0
    };
    
    // Calculate pod statuses
    allPods.forEach(([podId, pod]) => {
      const status = scheduler.calculatePodStatus(podId);
      if (status === 'impacted') podStats.impacted++;
      if (status === 'behind-schedule') podStats.behindSchedule++;
      if (status === 'on-schedule') podStats.onSchedule++;
    });
    
    // Task Statistics
    const taskStats = {
      total: allTasks.length,
      pending: allTasks.filter(t => t.status === 'Pending').length,
      inProgress: allTasks.filter(t => t.status === 'In Progress').length,
      complete: allTasks.filter(t => t.status === 'Complete').length,
      completionRate: allTasks.length > 0 
        ? ((allTasks.filter(t => t.status === 'Complete').length / allTasks.length) * 100).toFixed(1)
        : 0
    };
    
    // Station Performance
    const stationPerformance = {};
    for (let i = 1; i <= 5; i++) {
      const stationKey = `Station ${i}`;
      const stationTasks = allTasks.filter(t => t.station === stationKey);
      const completedTasks = stationTasks.filter(t => t.status === 'Complete');
      
      const totalEstimated = stationTasks.reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0);
      const totalActual = stationTasks.reduce((sum, t) => {
        return sum + ((t.actualHours || 0) * 60 + (t.actualMinutes || 0));
      }, 0);
      
      stationPerformance[stationKey] = {
        totalTasks: stationTasks.length,
        completedTasks: completedTasks.length,
        completionRate: stationTasks.length > 0 
          ? ((completedTasks.length / stationTasks.length) * 100).toFixed(1)
          : 0,
        estimatedHours: (totalEstimated / 60).toFixed(2),
        actualHours: (totalActual / 60).toFixed(2),
        variance: ((totalActual - totalEstimated) / 60).toFixed(2),
        efficiency: totalEstimated > 0 
          ? ((totalEstimated / totalActual) * 100).toFixed(1)
          : 100,
        podsInStation: allPods.filter(([_, p]) => p.currentStation === i).length
      };
    }
    
    // Worker Performance
    const workerPerformance = {};
    allTasks.forEach(task => {
      if (task.assignee) {
        if (!workerPerformance[task.assignee]) {
          workerPerformance[task.assignee] = {
            totalTasks: 0,
            completedTasks: 0,
            estimatedHours: 0,
            actualHours: 0,
            efficiency: 0
          };
        }
        workerPerformance[task.assignee].totalTasks++;
        if (task.status === 'Complete') workerPerformance[task.assignee].completedTasks++;
        workerPerformance[task.assignee].estimatedHours += (task.estimatedMinutes || 0) / 60;
        workerPerformance[task.assignee].actualHours += ((task.actualHours || 0) + (task.actualMinutes || 0) / 60);
      }
    });
    
    // Calculate worker efficiency
    Object.keys(workerPerformance).forEach(worker => {
      const w = workerPerformance[worker];
      w.efficiency = w.actualHours > 0 
        ? ((w.estimatedHours / w.actualHours) * 100).toFixed(1)
        : 100;
      w.estimatedHours = w.estimatedHours.toFixed(2);
      w.actualHours = w.actualHours.toFixed(2);
    });
    
    // Upcoming Inspections
    const upcomingInspections = allPods
      .filter(([_, pod]) => pod.inspectionDate && pod.inspectionDate.isAfter(today))
      .map(([podId, pod]) => ({
        podId,
        inspectionDate: pod.inspectionDate.format('YYYY-MM-DD'),
        daysUntil: pod.inspectionDate.diff(today, 'days'),
        incompleteTasks: allTasks.filter(t => t.podId === podId && t.status !== 'Complete').length,
        status: scheduler.calculatePodStatus(podId)
      }))
      .sort((a, b) => a.daysUntil - b.daysUntil)
      .slice(0, 10);
    
    // Bottleneck Analysis
    const bottlenecks = [];
    Object.entries(stationPerformance).forEach(([station, data]) => {
      if (parseFloat(data.efficiency) < 80) {
        bottlenecks.push({
          station,
          efficiency: data.efficiency,
          variance: data.variance,
          reason: 'Low efficiency - tasks taking longer than estimated'
        });
      }
      if (data.podsInStation > 2) {
        bottlenecks.push({
          station,
          podsInStation: data.podsInStation,
          reason: 'High pod count - potential congestion'
        });
      }
    });
    
    // Productivity Trends (last 7 days)
    const productivityTrend = [];
    for (let i = 6; i >= 0; i--) {
      const date = today.clone().subtract(i, 'days');
      const dateStr = date.format('YYYY-MM-DD');
      const tasksCompleted = allTasks.filter(t => {
        return t.actualEndDate && moment(t.actualEndDate).isSame(date, 'day');
      }).length;
      
      productivityTrend.push({
        date: dateStr,
        tasksCompleted,
        dayOfWeek: date.format('ddd')
      });
    }
    
    res.json({
      success: true,
      analytics: {
        podStats,
        taskStats,
        stationPerformance,
        workerPerformance,
        upcomingInspections,
        bottlenecks,
        productivityTrend,
        generatedAt: moment().format('YYYY-MM-DD HH:mm:ss')
      }
    });
  } catch (error) {
    res.status(400).json({ error: 'Failed to get dashboard analytics', details: error.message });
  }
});

// Notification System API Endpoints

// Get notifications for pods at risk
app.get('/api/notifications', (req, res) => {
  try {
    const notifications = [];
    const today = moment();
    
    // Check all pods for issues
    Array.from(scheduler.pods.entries()).forEach(([podId, pod]) => {
      const podTasks = Array.from(scheduler.detailedTasks.values()).filter(t => t.podId === podId);
      const podStatus = scheduler.calculatePodStatus(podId);
      
      // Notification: Pod is Impacted/Delayed
      if (podStatus === 'impacted') {
        notifications.push({
          id: `${podId}-impacted`,
          type: 'warning',
          severity: 'medium',
          podId: podId,
          title: `${podId} is Impacted/Delayed`,
          message: `Day 1 tasks not complete and it's Day 2+`,
          timestamp: moment().format('YYYY-MM-DD HH:mm:ss'),
          actionUrl: `/task-input?pod=${podId}`
        });
      }
      
      // Notification: Pod is Behind Schedule
      if (podStatus === 'behind-schedule') {
        notifications.push({
          id: `${podId}-behind`,
          type: 'error',
          severity: 'high',
          podId: podId,
          title: `${podId} is Behind Schedule`,
          message: `Day 2 not complete and it's Day 3+ - should have moved to next station`,
          timestamp: moment().format('YYYY-MM-DD HH:mm:ss'),
          actionUrl: `/task-input?pod=${podId}`
        });
      }
      
      // Notification: Inspection date approaching (within 3 days)
      if (pod.inspectionDate) {
        const daysUntilInspection = pod.inspectionDate.diff(today, 'days');
        if (daysUntilInspection <= 3 && daysUntilInspection >= 0) {
          const incompleteTasks = podTasks.filter(t => t.status !== 'Complete').length;
          if (incompleteTasks > 0) {
            notifications.push({
              id: `${podId}-inspection`,
              type: 'warning',
              severity: daysUntilInspection <= 1 ? 'high' : 'medium',
              podId: podId,
              title: `${podId} Inspection in ${daysUntilInspection} day(s)`,
              message: `${incompleteTasks} tasks still incomplete`,
              timestamp: moment().format('YYYY-MM-DD HH:mm:ss'),
              actionUrl: `/task-input?pod=${podId}`
            });
          }
        }
      }
      
      // Notification: Pod ready to move (all tasks complete)
      if (podStatus === 'on-schedule' && pod.currentStation && pod.currentStation < 5) {
        const currentStationTasks = podTasks.filter(t => t.station === `Station ${pod.currentStation}`);
        const allComplete = currentStationTasks.every(t => t.status === 'Complete');
        if (allComplete && currentStationTasks.length > 0) {
          notifications.push({
            id: `${podId}-ready`,
            type: 'success',
            severity: 'low',
            podId: podId,
            title: `${podId} Ready to Move`,
            message: `All Station ${pod.currentStation} tasks complete - ready for Station ${pod.currentStation + 1}`,
            timestamp: moment().format('YYYY-MM-DD HH:mm:ss'),
            actionUrl: `/production-lines`
          });
        }
      }
    });
    
    // Sort by severity (high -> medium -> low)
    const severityOrder = { high: 0, medium: 1, low: 2 };
    notifications.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
    
    res.json({ success: true, notifications, count: notifications.length });
  } catch (error) {
    res.status(400).json({ error: 'Failed to get notifications', details: error.message });
  }
});

// Get notification summary counts
app.get('/api/notifications/summary', (req, res) => {
  try {
    let impactedCount = 0;
    let behindCount = 0;
    let readyCount = 0;
    let inspectionSoonCount = 0;
    
    Array.from(scheduler.pods.entries()).forEach(([podId, pod]) => {
      const podStatus = scheduler.calculatePodStatus(podId);
      const today = moment();
      
      if (podStatus === 'impacted') impactedCount++;
      if (podStatus === 'behind-schedule') behindCount++;
      if (podStatus === 'on-schedule' && pod.currentStation && pod.currentStation < 5) readyCount++;
      
      if (pod.inspectionDate) {
        const daysUntil = pod.inspectionDate.diff(today, 'days');
        if (daysUntil <= 3 && daysUntil >= 0) inspectionSoonCount++;
      }
    });
    
    res.json({
      success: true,
      summary: {
        total: impactedCount + behindCount + readyCount + inspectionSoonCount,
        impacted: impactedCount,
        behind: behindCount,
        ready: readyCount,
        inspectionSoon: inspectionSoonCount
      }
    });
  } catch (error) {
    res.status(400).json({ error: 'Failed to get notification summary', details: error.message });
  }
});

// Pod Movement API Endpoints

// Move a pod to the next station
app.post('/api/pods/:podId/move-station', (req, res) => {
  try {
    const { podId } = req.params;
    const pod = scheduler.pods.get(podId);
    
    if (!pod) {
      return res.status(404).json({ error: 'Pod not found' });
    }
    
    if (pod.currentStation >= 5) {
      return res.status(400).json({ error: 'Pod is already at final station' });
    }
    
    pod.currentStation += 1;
    autoSave(); // Save after pod movement
    res.json({ success: true, pod: { id: podId, ...pod } });
  } catch (error) {
    res.status(400).json({ error: 'Failed to move pod', details: error.message });
  }
});

// Complete a pod (remove from line)
app.post('/api/pods/:podId/complete', (req, res) => {
  try {
    const { podId } = req.params;
    const pod = scheduler.pods.get(podId);
    
    if (!pod) {
      return res.status(404).json({ error: 'Pod not found' });
    }
    
    pod.status = 'Complete';
    pod.currentStation = null;
    autoSave(); // Save after pod completion
    res.json({ success: true, pod: { id: podId, ...pod } });
  } catch (error) {
    res.status(400).json({ error: 'Failed to complete pod', details: error.message });
  }
});

// Add a new pod to Station 1 (alternates between Line A and B)
app.post('/api/pods/add-new', (req, res) => {
  try {
    const { podName, modalId, inspectionDate, completionDate } = req.body;
    const today = moment();
    
    // Generate pod ID (no line assignment yet)
    const existingPods = Array.from(scheduler.pods.keys());
    const podNumber = existingPods.length + 1;
    const podId = podName || `Pod ${podNumber}`;
    
    // Create new pod in queue (no line or station assigned)
    const newPod = {
      line: null,  // Not assigned to a line yet
      inspectionDate: inspectionDate ? moment(inspectionDate) : today.clone().add(34, 'days'),
      completionDate: completionDate ? moment(completionDate) : today.clone().add(29, 'days'),
      daysBeforeInspection: 5,
      currentStation: null,  // Not assigned to a station yet
      startDate: today,
      status: 'Queued',  // Status is Queued until manually placed
      modalId: modalId || null
    };
    
    scheduler.pods.set(podId, newPod);
    
    // Generate station-based tasks for this pod (NEW SYSTEM)
    scheduler.generateStationTasksForPod(podId, newPod.startDate);
    
    // Generate offline/pre-production tasks for this pod
    scheduler.generateOfflineTasksForPod(podId);
    
    autoSave(); // Save after adding new pod
    res.json({ success: true, pod: { id: podId, ...newPod } });
  } catch (error) {
    res.status(400).json({ error: 'Failed to add new pod', details: error.message });
  }
});

// Manual pod movement to specific line and station
app.post('/api/pods/:podId/move', (req, res) => {
  try {
    const { podId } = req.params;
    const { line, station } = req.body;
    
    const pod = scheduler.pods.get(podId);
    if (!pod) {
      return res.status(404).json({ error: 'Pod not found' });
    }
    
    // Validate station
    if (station < 1 || station > 5) {
      return res.status(400).json({ error: 'Station must be between 1 and 5' });
    }
    
    // Validate line
    if (line !== 'A' && line !== 'B') {
      return res.status(400).json({ error: 'Line must be A or B' });
    }
    
    // Update pod
    pod.line = line;
    pod.currentStation = station;
    pod.status = 'In Progress';
    
    scheduler.pods.set(podId, pod);
    autoSave();
    
    res.json({ 
      success: true, 
      pod: {
        id: podId,
        line: pod.line,
        currentStation: pod.currentStation,
        status: pod.status
      }
    });
  } catch (error) {
    res.status(400).json({ error: 'Failed to move pod', details: error.message });
  }
});

// Remove pod from production line (move to queue)
app.post('/api/pods/:podId/remove-from-line', (req, res) => {
  try {
    const { podId } = req.params;
    
    const pod = scheduler.pods.get(podId);
    if (!pod) {
      return res.status(404).json({ error: 'Pod not found' });
    }
    
    // Remove from line
    pod.currentStation = null;
    pod.line = null;
    pod.status = 'Queued';
    
    scheduler.pods.set(podId, pod);
    autoSave();
    
    res.json({ 
      success: true, 
      pod: {
        id: podId,
        status: 'Queued'
      }
    });
  } catch (error) {
    res.status(400).json({ error: 'Failed to remove pod from line', details: error.message });
  }
});

// Move all pods down one station (daily progression) - DEPRECATED
app.post('/api/pods/advance-all', (req, res) => {
  try {
    const movedPods = [];
    const completedPods = [];
    
    scheduler.pods.forEach((pod, podId) => {
      if (pod.status === 'In Progress' && pod.currentStation) {
        if (pod.currentStation === 5) {
          // Pod completes and leaves the line
          pod.status = 'Complete';
          pod.currentStation = null;
          completedPods.push({ id: podId, ...pod });
        } else {
          // Pod moves to next station
          pod.currentStation += 1;
          movedPods.push({ id: podId, station: pod.currentStation });
        }
      }
    });
    
    autoSave(); // Save after advancing all pods
    res.json({ 
      success: true, 
      movedPods, 
      completedPods,
      message: `Moved ${movedPods.length} pods, completed ${completedPods.length} pods`
    });
  } catch (error) {
    res.status(400).json({ error: 'Failed to advance pods', details: error.message });
  }
});

// Delete a pod
app.delete('/api/pods/:podId', (req, res) => {
  try {
    const { podId } = req.params;
    
    if (!scheduler.pods.has(podId)) {
      return res.status(404).json({ error: 'Pod not found' });
    }
    
    // Delete pod
    scheduler.pods.delete(podId);
    
    // Delete all tasks for this pod
    const tasksToDelete = [];
    scheduler.detailedTasks.forEach((task, taskId) => {
      if (task.podId === podId) {
        tasksToDelete.push(taskId);
      }
    });
    
    tasksToDelete.forEach(taskId => {
      scheduler.detailedTasks.delete(taskId);
    });
    
    autoSave(); // Save after deleting pod
    res.json({ 
      success: true, 
      message: `Deleted pod ${podId} and ${tasksToDelete.length} associated tasks`
    });
  } catch (error) {
    res.status(400).json({ error: 'Failed to delete pod', details: error.message });
  }
});

// ============================================
// SETTINGS API ENDPOINTS
// ============================================

// Get current settings
app.get('/api/settings', (req, res) => {
  // Include station tasks in settings
  const settings = {
    ...appSettings,
    stationTasks: scheduler.stationTasks
  };
  res.json(settings);
});

// Update settings
app.put('/api/settings', (req, res) => {
  try {
    const newSettings = req.body;
    
    // Update general settings
    if (newSettings.companyName) appSettings.companyName = newSettings.companyName;
    if (newSettings.workStartTime) appSettings.workStartTime = newSettings.workStartTime;
    if (newSettings.workEndTime) appSettings.workEndTime = newSettings.workEndTime;
    if (newSettings.workingDaysPerWeek !== undefined) appSettings.workingDaysPerWeek = newSettings.workingDaysPerWeek;
    if (newSettings.autoAdvancePods !== undefined) appSettings.autoAdvancePods = newSettings.autoAdvancePods;
    if (newSettings.emailNotifications !== undefined) appSettings.emailNotifications = newSettings.emailNotifications;
    
    // Update station tasks (NEW SYSTEM)
    if (newSettings.stationTasks) {
      scheduler.stationTasks = newSettings.stationTasks;
      appSettings.stationTasks = newSettings.stationTasks;
      console.log('✅ Station tasks updated');
    }
    
    // Update task templates (LEGACY - kept for backward compatibility)
    if (newSettings.taskTemplates && Array.isArray(newSettings.taskTemplates)) {
      appSettings.taskTemplates = newSettings.taskTemplates;
      
      // Update scheduler task templates
      scheduler.taskTemplates = newSettings.taskTemplates.map((t, index) => ({
        id: `T${String(index + 1).padStart(3, '0')}`,
        name: t.name,
        sequence: t.sequence,
        daysBeforeInspection: t.daysFromCompletion,
        estimatedMinutes: t.estimatedMinutes,
        estimatedHours: t.estimatedMinutes / 60,
        category: 'Custom',
        station: 'Pod-Line 1',
        assignee: t.assignee
      }));
    }
    
    // Save to file
    saveSettings();
    
    res.json({ success: true, settings: appSettings });
  } catch (error) {
    res.status(400).json({ error: 'Failed to update settings', details: error.message });
  }
});

// Global error handler (must be last)
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: 'An unexpected error occurred. Please try again or contact support.',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `The endpoint ${req.method} ${req.path} does not exist.`
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Start date: ${START_DATE.format('YYYY-MM-DD')}`);
});