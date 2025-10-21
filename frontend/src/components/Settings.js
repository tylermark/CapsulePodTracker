import React, { useState, useEffect } from 'react';
import apiClient, { handleApiCall } from '../utils/apiClient';
import { useToast } from '../hooks/useToast';
import Toast from './Toast';

const Settings = () => {
  const { toasts, hideToast, showSuccess, showError, showWarning } = useToast();
  const [settings, setSettings] = useState({
    companyName: 'Bathroom Pod Production',
    workStartTime: '08:00',
    workEndTime: '17:00',
    workingDaysPerWeek: 5,
    autoAdvancePods: false,
    emailNotifications: true
  });
  
  const [loading, setLoading] = useState(true);

  const [expandedSections, setExpandedSections] = useState({
    general: false,
    automation: false,
    taskTemplates: false
  });

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const result = await handleApiCall(() => apiClient.get('/api/settings'), 'Loading settings');
      
      if (result.success) {
        const data = result.data;
        setSettings({
          companyName: data.companyName,
          workStartTime: data.workStartTime,
          workEndTime: data.workEndTime,
          workingDaysPerWeek: data.workingDaysPerWeek,
          autoAdvancePods: data.autoAdvancePods,
          emailNotifications: data.emailNotifications
        });
        
        if (data.taskTemplates && data.taskTemplates.length > 0) {
          setTaskTemplates(data.taskTemplates);
        }
      } else {
        console.error('Error loading settings:', result.error);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error loading settings:', error);
      setLoading(false);
    }
  };

  const [taskTemplates, setTaskTemplates] = useState([
    { sequence: 1, name: 'Electrical Penetrations', assignee: 'Andrew/Enrique', estimatedMinutes: 1440, daysFromCompletion: 26 },
    { sequence: 2, name: 'Cut Drywall', assignee: 'Jason/Ivan', estimatedMinutes: 90, daysFromCompletion: 25 },
    { sequence: 3, name: 'Tile Work', assignee: 'Anthony', estimatedMinutes: 120, daysFromCompletion: 24 },
    { sequence: 4, name: 'Tile Work & Mortar Dry', assignee: 'Anthony', estimatedMinutes: 120, daysFromCompletion: 23 },
    { sequence: 5, name: 'Waterproof & Assembly', assignee: 'Andrew', estimatedMinutes: 60, daysFromCompletion: 22 },
    { sequence: 6, name: 'Set Wall', assignee: 'Jason/Ivan', estimatedMinutes: 360, daysFromCompletion: 21 },
    { sequence: 7, name: 'Set Vanity', assignee: 'Jason/Ivan', estimatedMinutes: 240, daysFromCompletion: 20 },
    { sequence: 8, name: 'Plumbing Rough-In', assignee: 'Jason/Ivan', estimatedMinutes: 60, daysFromCompletion: 19 },
    { sequence: 9, name: 'Waterproof Assembly', assignee: 'Andrew', estimatedMinutes: 120, daysFromCompletion: 18 },
    { sequence: 10, name: 'Shower Trim', assignee: 'Jason/Ivan', estimatedMinutes: 60, daysFromCompletion: 17 },
    { sequence: 11, name: 'Electrical Rough', assignee: 'Electrician', estimatedMinutes: 120, daysFromCompletion: 16 },
    { sequence: 12, name: 'Plumbing Penetrations QC', assignee: 'Loren', estimatedMinutes: 30, daysFromCompletion: 15 },
    { sequence: 13, name: 'Caulk Mech 1', assignee: 'Zach', estimatedMinutes: 30, daysFromCompletion: 14 },
    { sequence: 14, name: 'Paint Coats', assignee: 'Everardo/Lisandro', estimatedMinutes: 30, daysFromCompletion: 13 },
    { sequence: 15, name: 'Primer Coat', assignee: 'Everardo', estimatedMinutes: 90, daysFromCompletion: 12 },
    { sequence: 16, name: 'Plumbing Trim', assignee: 'Jason/Ivan', estimatedMinutes: 120, daysFromCompletion: 11 },
    { sequence: 17, name: 'Insulation', assignee: 'Insulation', estimatedMinutes: 90, daysFromCompletion: 10 },
    { sequence: 18, name: 'Primer Coat 2', assignee: 'Everardo', estimatedMinutes: 90, daysFromCompletion: 9 },
    { sequence: 19, name: 'Plumbing Penetration Test', assignee: 'Loren', estimatedMinutes: 30, daysFromCompletion: 8 },
    { sequence: 20, name: 'Set Door', assignee: 'Jason/Ivan', estimatedMinutes: 90, daysFromCompletion: 7 },
    { sequence: 21, name: 'Electrical Paint', assignee: 'Electrician/Painter', estimatedMinutes: 30, daysFromCompletion: 6 },
    { sequence: 22, name: 'Set Toilet', assignee: 'Jason/Ivan', estimatedMinutes: 30, daysFromCompletion: 5 },
    { sequence: 23, name: 'Caulk Mech 2', assignee: 'Zach', estimatedMinutes: 30, daysFromCompletion: 4 },
    { sequence: 24, name: 'Final Paint', assignee: 'Everardo', estimatedMinutes: 90, daysFromCompletion: 3 },
    { sequence: 25, name: 'Final QC', assignee: 'Loren', estimatedMinutes: 60, daysFromCompletion: 2 },
    { sequence: 26, name: 'Final Touches', assignee: 'Jason/Ivan', estimatedMinutes: 60, daysFromCompletion: 1 },
    { sequence: 27, name: 'Pre-Inspection Review', assignee: 'Loren', estimatedMinutes: 30, daysFromCompletion: 0 }
  ]);

  const toggleSection = (section) => {
    setExpandedSections({
      ...expandedSections,
      [section]: !expandedSections[section]
    });
  };

  const updateTaskTemplate = (index, field, value) => {
    const updated = [...taskTemplates];
    updated[index][field] = value;
    setTaskTemplates(updated);
  };

  const addTask = () => {
    const newTask = {
      sequence: taskTemplates.length + 1,
      name: 'New Task',
      assignee: '',
      estimatedMinutes: 60,
      daysFromCompletion: 0
    };
    setTaskTemplates([...taskTemplates, newTask]);
  };

  const removeTask = (index) => {
    setTaskToDelete(index);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    const updated = taskTemplates.filter((_, i) => i !== taskToDelete);
    setTaskTemplates(updated);
    setShowDeleteConfirm(false);
    setTaskToDelete(null);
  };

  const handleSave = async () => {
    try {
      const result = await handleApiCall(
        () => apiClient.put('/api/settings', {
          companyName: settings.companyName,
          workStartTime: settings.workStartTime,
          workEndTime: settings.workEndTime,
          workingDaysPerWeek: settings.workingDaysPerWeek,
          autoAdvancePods: settings.autoAdvancePods,
          emailNotifications: settings.emailNotifications,
          taskTemplates: taskTemplates
        }),
        'Saving settings'
      );
      
      if (result.success && result.data.success) {
        showSuccess('Settings saved successfully!');
        setShowSaveConfirm(true);
      } else {
        showError(result.error || 'Failed to save settings. Please try again.');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      showError('Failed to save settings. Please try again.');
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <p>Loading settings...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <h2 style={{ marginBottom: '30px' }}>⚙️ Settings</h2>

      {/* General Settings */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        marginBottom: '20px',
        overflow: 'hidden'
      }}>
        <div 
          onClick={() => toggleSection('general')}
          style={{
            padding: '20px 30px',
            cursor: 'pointer',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: expandedSections.general ? '#f8f9fa' : 'white',
            borderBottom: expandedSections.general ? '2px solid #e9ecef' : 'none'
          }}
        >
          <h3 style={{ margin: 0 }}>General Settings</h3>
          <span style={{ fontSize: '20px', transition: 'transform 0.3s ease', transform: expandedSections.general ? 'rotate(180deg)' : 'rotate(0deg)' }}>
            ▼
          </span>
        </div>
        
        {expandedSections.general && (
          <div style={{ padding: '30px' }}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                Company Name
              </label>
              <input
                type="text"
                value={settings.companyName}
                onChange={(e) => setSettings({...settings, companyName: e.target.value})}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '2px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                Work Hours
              </label>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <div>
                  <label style={{ fontSize: '13px', color: '#666', marginBottom: '5px', display: 'block' }}>Start Time</label>
                  <input
                    type="time"
                    value={settings.workStartTime}
                    onChange={(e) => setSettings({...settings, workStartTime: e.target.value})}
                    style={{
                      padding: '12px',
                      border: '2px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '14px'
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '13px', color: '#666', marginBottom: '5px', display: 'block' }}>End Time</label>
                  <input
                    type="time"
                    value={settings.workEndTime}
                    onChange={(e) => setSettings({...settings, workEndTime: e.target.value})}
                    style={{
                      padding: '12px',
                      border: '2px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '14px'
                    }}
                  />
                </div>
              </div>
              <p style={{ fontSize: '13px', color: '#666', marginTop: '5px' }}>
                Daily work schedule for production floor
              </p>
            </div>

            <div style={{ marginBottom: '0' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                Working Days Per Week
              </label>
              <input
                type="number"
                min="1"
                max="7"
                value={settings.workingDaysPerWeek}
                onChange={(e) => setSettings({...settings, workingDaysPerWeek: parseInt(e.target.value)})}
                style={{
                  width: '200px',
                  padding: '12px',
                  border: '2px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Automation Settings */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        marginBottom: '20px',
        overflow: 'hidden'
      }}>
        <div 
          onClick={() => toggleSection('automation')}
          style={{
            padding: '20px 30px',
            cursor: 'pointer',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: expandedSections.automation ? '#f8f9fa' : 'white',
            borderBottom: expandedSections.automation ? '2px solid #e9ecef' : 'none'
          }}
        >
          <h3 style={{ margin: 0 }}>Automation</h3>
          <span style={{ fontSize: '20px', transition: 'transform 0.3s ease', transform: expandedSections.automation ? 'rotate(180deg)' : 'rotate(0deg)' }}>
            ▼
          </span>
        </div>
        
        {expandedSections.automation && (
          <div style={{ padding: '30px' }}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={settings.autoAdvancePods}
                  onChange={(e) => setSettings({...settings, autoAdvancePods: e.target.checked})}
                  style={{ width: '20px', height: '20px', marginRight: '10px', cursor: 'pointer' }}
                />
                <span style={{ fontWeight: '600' }}>Auto-advance pods daily</span>
              </label>
              <div style={{ fontSize: '13px', color: '#666', marginTop: '8px', marginLeft: '30px', background: '#f8f9fa', padding: '12px', borderRadius: '6px', borderLeft: '3px solid #667eea' }}>
                <p style={{ margin: '0 0 8px 0', fontWeight: '600' }}>How it works:</p>
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                  <li>Each day at end of work hours, all pods automatically move to the next station</li>
                  <li>Pod at Station 5 completes and leaves the production line</li>
                  <li>New pod enters Station 1 on alternating line (A → B → A → B)</li>
                  <li>This maintains continuous flow with 5 pods always in production</li>
                  <li>Manual override available - you can still move pods individually</li>
                </ul>
              </div>
            </div>

            <div style={{ marginBottom: '0' }}>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={settings.emailNotifications}
                  onChange={(e) => setSettings({...settings, emailNotifications: e.target.checked})}
                  style={{ width: '20px', height: '20px', marginRight: '10px', cursor: 'pointer' }}
                />
                <span style={{ fontWeight: '600' }}>Email notifications</span>
              </label>
              <p style={{ fontSize: '13px', color: '#666', marginTop: '5px', marginLeft: '30px' }}>
                Send email alerts for overdue tasks and upcoming inspections
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Task Templates */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        marginBottom: '20px',
        overflow: 'hidden'
      }}>
        <div 
          onClick={() => toggleSection('taskTemplates')}
          style={{
            padding: '20px 30px',
            cursor: 'pointer',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: expandedSections.taskTemplates ? '#f8f9fa' : 'white',
            borderBottom: expandedSections.taskTemplates ? '2px solid #e9ecef' : 'none'
          }}
        >
          <h3 style={{ margin: 0 }}>Task Templates ({taskTemplates.length} Tasks)</h3>
          <span style={{ fontSize: '20px', transition: 'transform 0.3s ease', transform: expandedSections.taskTemplates ? 'rotate(180deg)' : 'rotate(0deg)' }}>
            ▼
          </span>
        </div>
        
        {expandedSections.taskTemplates && (
          <div style={{ padding: '30px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <p style={{ color: '#666', margin: 0 }}>
                Customize task names, order, assignees, estimated time, and target dates (days from completion date)
              </p>
              <button
                onClick={addTask}
                style={{
                  padding: '10px 20px',
                  background: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
              >
                <span style={{ fontSize: '18px' }}>+</span> Add Task
              </button>
            </div>
            
            {/* Table Header */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: '60px 2fr 1.5fr 120px 150px 80px',
              gap: '10px',
              padding: '12px',
              background: '#f8f9fa',
              borderRadius: '6px',
              fontWeight: '600',
              marginBottom: '10px'
            }}>
              <div>Order</div>
              <div>Task Name</div>
              <div>Assignee</div>
              <div>Est. Minutes</div>
              <div>Days from Completion</div>
              <div>Actions</div>
            </div>

            {/* Task Rows */}
            <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
              {taskTemplates.map((task, index) => (
                <div key={index} style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '60px 2fr 1.5fr 120px 150px 80px',
                  gap: '10px',
                  padding: '10px',
                  borderBottom: '1px solid #e9ecef',
                  alignItems: 'center'
                }}>
                  <input
                    type="number"
                    value={task.sequence}
                    onChange={(e) => updateTaskTemplate(index, 'sequence', parseInt(e.target.value))}
                    style={{
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      fontSize: '14px',
                      width: '50px'
                    }}
                  />
                  <input
                    type="text"
                    value={task.name}
                    onChange={(e) => updateTaskTemplate(index, 'name', e.target.value)}
                    style={{
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      fontSize: '14px'
                    }}
                  />
                  <input
                    type="text"
                    value={task.assignee}
                    onChange={(e) => updateTaskTemplate(index, 'assignee', e.target.value)}
                    style={{
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      fontSize: '14px'
                    }}
                  />
                  <input
                    type="number"
                    value={task.estimatedMinutes}
                    onChange={(e) => updateTaskTemplate(index, 'estimatedMinutes', parseInt(e.target.value))}
                    style={{
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      fontSize: '14px'
                    }}
                  />
                  <input
                    type="number"
                    value={task.daysFromCompletion}
                    onChange={(e) => updateTaskTemplate(index, 'daysFromCompletion', parseInt(e.target.value))}
                    style={{
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      fontSize: '14px'
                    }}
                  />
                  <button
                    onClick={() => removeTask(index)}
                    style={{
                      padding: '8px',
                      background: '#dc3545',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                    title="Delete task"
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Save Button */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
        <button
          onClick={handleSave}
          style={{
            padding: '12px 32px',
            background: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '16px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
          }}
        >
          Save Settings
        </button>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: '#2d3748',
            borderRadius: '8px',
            padding: '24px',
            minWidth: '400px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            color: 'white'
          }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '600' }}>
              {taskToDelete !== null && taskTemplates[taskToDelete]?.name}
            </h3>
            <p style={{ margin: '0 0 24px 0', color: '#cbd5e0', fontSize: '14px' }}>
              Are you sure you want to remove this task?
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setTaskToDelete(null);
                }}
                style={{
                  padding: '8px 16px',
                  background: '#4a5568',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600'
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                style={{
                  padding: '8px 16px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600'
                }}
              >
                Ok
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Confirmation Modal */}
      {showSaveConfirm && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: '#2d3748',
            borderRadius: '8px',
            padding: '24px',
            minWidth: '400px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            color: 'white'
          }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '600' }}>
              Settings Saved Successfully
            </h3>
            <p style={{ margin: '0 0 24px 0', color: '#cbd5e0', fontSize: '14px' }}>
              Your settings have been saved and will be applied to all new pods.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowSaveConfirm(false)}
                style={{
                  padding: '8px 16px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600'
                }}
              >
                Ok
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      {toasts.map(toast => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          duration={toast.duration}
          onClose={() => hideToast(toast.id)}
        />
      ))}
    </div>
  );
};

export default Settings;
