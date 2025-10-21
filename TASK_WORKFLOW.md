# Bathroom Pod Production Task Workflow

## Standard Task Sequence for All Pods

Every pod follows this exact 27-task sequence. Target dates are automatically calculated based on the pod's inspection date.

| # | Task Name | Assignee | Station | Days Before | Est. Mins |
|---|-----------|----------|---------|-------------|-----------|
| 1 | Electrical Penetrations | Andrew/Enrique | Pod-Line 1 | 26 | 1440 (24h) |
| 2 | Cut Drywall | Jason/Ivan | Pod-Line 1 | 25 | 90 (1.5h) |
| 3 | Tile Work | Anthony | Pod-Line 2 | 24 | 120 (2h) |
| 4 | Tile Work & Mortar Dry | Anthony | Pod-Line 2 | 23 | 120 (2h) |
| 5 | Waterproof & Assembly | Andrew | Pod-Line 1 | 22 | 60 (1h) |
| 6 | Set Wall | Jason/Ivan | Pod-Line 2 | 21 | 360 (6h) |
| 7 | Set Vanity | Jason/Ivan | Pod-Line 2 | 20 | 240 (4h) |
| 8 | Plumbing Rough-In | Jason/Ivan | Pod-Line 1 | 19 | 60 (1h) |
| 9 | Waterproof Assembly | Andrew | Pod-Line 1 | 18 | 120 (2h) |
| 10 | Shower Trim | Jason/Ivan | Pod-Line 2 | 17 | 60 (1h) |
| 11 | Electrical Rough | Electrician | Pod-Line 1 | 16 | 120 (2h) |
| 12 | Plumbing Penetrations QC | Loren | Pod-Line 1 | 15 | 30 (0.5h) |
| 13 | Caulk Mech 1 | Zach | Pod-Line 2 | 14 | 30 (0.5h) |
| 14 | Paint Coats | Everardo/Lisandro | Pod-Line 3 | 13 | 30 (0.5h) |
| 15 | Primer Coat | Everardo | Pod-Line 3 | 12 | 90 (1.5h) |
| 16 | Plumbing Trim | Jason/Ivan | Pod-Line 2 | 11 | 120 (2h) |
| 17 | Insulation | Insulation | Pod-Line 2 | 10 | 90 (1.5h) |
| 18 | Primer Coat 2 | Everardo | Pod-Line 3 | 9 | 90 (1.5h) |
| 19 | Plumbing Penetration Test | Loren | Pod-Line 1 | 8 | 30 (0.5h) |
| 20 | Set Door | Jason/Ivan | Pod-Line 2 | 7 | 90 (1.5h) |
| 21 | Electrical Paint | Electrician/Painter | Pod-Line 1 | 6 | 30 (0.5h) |
| 22 | Set Toilet | Jason/Ivan | Pod-Line 2 | 5 | 30 (0.5h) |
| 23 | Caulk Mech 2 | Zach | Pod-Line 2 | 4 | 30 (0.5h) |
| 24 | Plumbing Fixtures - Vanity | Jason/Ivan | Pod-Line 2 | 3 | 120 (2h) |
| 25 | Electrical Devices and Plates | Electrician | Pod-Line 1 | 2 | 120 (2h) |
| 26 | Plumbing Accessories | Jason/Ivan | Pod-Line 2 | 1 | 90 (1.5h) |
| 27 | Final QC | Loren | QC/Misc | 1 | 15 (0.25h) |

## Total Estimated Time per Pod: 3855 minutes (64.25 hours)

## How It Works

1. **Set Inspection Date**: Each pod has a specific inspection date
2. **Automatic Calculation**: All 14 task target dates are calculated backwards from the inspection date
3. **Example**: 
   - Inspection Date: January 15, 2025
   - Task 1 (Cut Drywall) Target: December 20, 2024 (26 days before)
   - Task 14 (Final QC) Target: January 10, 2025 (5 days before)

## Using the System

### Generate All Tasks for a Pod
1. Go to **Pod Management** tab
2. Find the pod card
3. Click **Generate Tasks** button
4. System creates all 14 tasks with calculated target dates
5. Assign workers to each task as needed

### Track Progress
1. Go to **Task Management** tab
2. Filter by pod to see all tasks
3. Update status (Pending → In Progress → Complete)
4. Record actual hours and dates
5. Add notes for any issues or delays

### Update Inspection Date
1. If inspection date changes, go to **Pod Management**
2. Click **Edit Date** on the pod
3. Enter new inspection date
4. System automatically recalculates all task target dates

## Categories

- **Drywall**: Drywall cutting and installation
- **Plumbing**: All plumbing work (rough-in, fixtures, connections)
- **Electrical**: Electrical rough-in and connections
- **Finishing**: Tile, paint, trim work
- **Fixtures**: Vanity and fixture installation
- **Structure**: Waterproofing and assembly
- **Insulation**: Insulation installation
- **QC**: Quality control and final inspection

## Stations (Pod Lines)

- **Pod-Line 1**: Initial work (drywall, plumbing rough, electrical rough, waterproofing)
- **Pod-Line 2**: Mid-stage work (tile, fixtures, insulation, plumbing fixtures)
- **Pod-Line 3**: Finishing work (paint)
- **QC/Misc**: Final quality control and miscellaneous tasks

## Team Members

- **Andrew/Enrique**: Drywall cutting and preparation
- **Andrew**: Waterproofing and assembly
- **Jason/Ivan**: Primary plumbing and tile work team
- **Electrician**: Electrical rough-in work
- **Painter**: Paint coats and finishing
- **Insulation**: Insulation installation
- **Loren**: Quality control and final inspection

## Current Pods

1. **Pod 1** - Inspection: January 15, 2025
2. **Pod 2** - Inspection: January 22, 2025
3. **Pod 3** - Inspection: January 29, 2025
4. **Pod 4** - Inspection: February 5, 2025
5. **Pod 5** - Inspection: February 12, 2025

Each pod has 5 days buffer between completion target and inspection date.
