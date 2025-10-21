const XLSX = require('xlsx');
const moment = require('moment');
const path = require('path');

// Create sample data for testing
function createSampleExcelData() {
  const workbook = XLSX.utils.book_new();
  
  // Sample delays data
  const delaysData = [
    {
      Date: '2025-10-18',
      Line: 'A',
      Station: 3,
      DelayHours: 2,
      Reason: 'Equipment maintenance'
    },
    {
      Date: '2025-10-19',
      Line: 'B',
      Station: 2,
      DelayHours: 1.5,
      Reason: 'Material shortage'
    },
    {
      Date: '2025-10-20',
      Line: 'A',
      Station: 5,
      DelayHours: 3,
      Reason: 'Quality inspection delay'
    },
    {
      Date: '2025-10-21',
      Line: 'B',
      Station: 4,
      DelayHours: 0.5,
      Reason: 'Minor electrical issue'
    },
    {
      Date: '2025-10-22',
      Line: 'A',
      Station: 1,
      DelayHours: 4,
      Reason: 'Supplier delivery delay'
    }
  ];

  // Sample tasks data
  const tasksData = [
    {
      Date: '2025-10-18',
      Line: 'A',
      Station: 1,
      TaskID: 'T001',
      Description: 'Install plumbing fixtures',
      Duration: '4 hours'
    },
    {
      Date: '2025-10-18',
      Line: 'B',
      Station: 2,
      TaskID: 'T002',
      Description: 'Electrical wiring installation',
      Duration: '3 hours'
    },
    {
      Date: '2025-10-19',
      Line: 'A',
      Station: 4,
      TaskID: 'T003',
      Description: 'Final quality inspection',
      Duration: '2 hours'
    },
    {
      Date: '2025-10-19',
      Line: 'B',
      Station: 3,
      TaskID: 'T004',
      Description: 'Tile installation',
      Duration: '6 hours'
    },
    {
      Date: '2025-10-20',
      Line: 'A',
      Station: 2,
      TaskID: 'T005',
      Description: 'HVAC system setup',
      Duration: '5 hours'
    },
    {
      Date: '2025-10-20',
      Line: 'B',
      Station: 5,
      TaskID: 'T006',
      Description: 'Final assembly and testing',
      Duration: '3 hours'
    },
    {
      Date: '2025-10-21',
      Line: 'A',
      Station: 3,
      TaskID: 'T007',
      Description: 'Waterproofing application',
      Duration: '4 hours'
    },
    {
      Date: '2025-10-21',
      Line: 'B',
      Station: 1,
      TaskID: 'T008',
      Description: 'Frame assembly',
      Duration: '5 hours'
    }
  ];

  // Create worksheets
  const delaysWorksheet = XLSX.utils.json_to_sheet(delaysData);
  const tasksWorksheet = XLSX.utils.json_to_sheet(tasksData);

  // Add worksheets to workbook
  XLSX.utils.book_append_sheet(workbook, delaysWorksheet, 'Delays');
  XLSX.utils.book_append_sheet(workbook, tasksWorksheet, 'Tasks');

  // Write the file
  const filePath = path.join(__dirname, '..', 'sample-data', 'ProductionData.xlsx');
  XLSX.writeFile(workbook, filePath);
  
  console.log(`Sample Excel file created at: ${filePath}`);
  console.log('Delays entries:', delaysData.length);
  console.log('Tasks entries:', tasksData.length);
}

// Run if called directly
if (require.main === module) {
  createSampleExcelData();
}

module.exports = { createSampleExcelData };