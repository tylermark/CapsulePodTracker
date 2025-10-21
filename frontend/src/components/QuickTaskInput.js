import React, { useState, useEffect } from 'react';
import { ClipboardList } from 'lucide-react';
import apiClient, { handleApiCall } from '../utils/apiClient';
import moment from 'moment';
import SearchBar from './SearchBar';
import { useTheme } from '../contexts/ThemeContext';
import { TabLayout } from './TabLayout';

const QuickTaskInput = ({ refreshTrigger, onDataChange }) => {
  const { colors } = useTheme();
  const [pods, setPods] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedPod, setSelectedPod] = useState('Pod A1');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [showAddPod, setShowAddPod] = useState(false);
  const [showDeletePod, setShowDeletePod] = useState(false);
  const [podToDelete, setPodToDelete] = useState(null);
  const [expandedNotes, setExpandedNotes] = useState({});
  const [editingNotes, setEditingNotes] = useState({});
  const [runningTimers, setRunningTimers] = useState({});
  const [elapsedTimes, setElapsedTimes] = useState({});
  const [newPodForm, setNewPodForm] = useState({
    podId: '',
    modalId: '',
    inspectionDate: moment().add(34, 'days').format('YYYY-MM-DD'),
    completionDate: moment().add(29, 'days').format('YYYY-MM-DD')
  });

  useEffect(() => {
    fetchData();
  }, [refreshTrigger]); // Re-fetch when refreshTrigger changes

  const fetchData = async () => {
    try {
      setLoading(true);
      const [podsResult, tasksResult] = await Promise.all([
        handleApiCall(() => apiClient.get('/api/pods'), 'Loading pods'),
        handleApiCall(() => apiClient.get('/api/detailed-tasks'), 'Loading tasks')
      ]);
      
      if (podsResult.success && tasksResult.success) {
        setPods(podsResult.data);
        setTasks(tasksResult.data);
      } else {
        console.error('Failed to load data:', podsResult.error || tasksResult.error);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickStatusUpdate = async (taskId, newStatus) => {
    setUpdating(taskId);
    try {
      const task = tasks.find(t => t.id === taskId);
      const updates = {
        ...task,
        status: newStatus
      };

      // Auto-fill dates based on status
      if (newStatus === 'In Progress' && !task.actualStartDate) {
        updates.actualStartDate = moment().format('YYYY-MM-DD');
      }
      if (newStatus === 'Complete') {
        if (!task.actualStartDate) {
          updates.actualStartDate = moment().format('YYYY-MM-DD');
        }
        updates.actualEndDate = moment().format('YYYY-MM-DD');
        // Only set actual time to estimated if no actual time has been tracked
        if (!task.actualHours && !task.actualMinutes) {
          updates.actualHours = task.estimatedHours;
          updates.actualMinutes = task.estimatedMinutes;
        }
      }

      const result = await handleApiCall(
        () => apiClient.put(`/api/detailed-tasks/${taskId}`, updates),
        'Updating task'
      );
      
      if (result.success) {
        await fetchData();
      } else {
        console.error('Failed to update task:', result.error);
      }
      
      // Notify parent component that data changed
      if (onDataChange) {
        onDataChange();
      }
    } catch (err) {
      console.error('Error updating task:', err);
    } finally {
      setUpdating(null);
    }
  };

  const getPodTasks = (podId) => {
    return tasks
      .filter(t => t.podId === podId)
      .sort((a, b) => a.sequence - b.sequence);
  };

  const getProgressColor = (completed, total) => {
    const percentage = (completed / total) * 100;
    if (percentage >= 75) return '#28a745'; // Green
    if (percentage >= 50) return '#ffc107'; // Yellow
    if (percentage >= 25) return '#fd7e14'; // Orange
    return '#dc3545'; // Red
  };

  // Timer functions
  const startTimer = async (taskId) => {
    try {
      const result = await handleApiCall(
        () => apiClient.post(`/api/detailed-tasks/${taskId}/start-timer`),
        'Starting timer'
      );
      
      if (result.success) {
        setRunningTimers(prev => ({ ...prev, [taskId]: Date.now() }));
        await fetchData();
        if (onDataChange) onDataChange();
      }
    } catch (err) {
      console.error('Error starting timer:', err);
    }
  };

  const stopTimer = async (taskId) => {
    try {
      const result = await handleApiCall(
        () => apiClient.post(`/api/detailed-tasks/${taskId}/stop-timer`),
        'Stopping timer'
      );
      
      if (result.success) {
        setRunningTimers(prev => {
          const newTimers = { ...prev };
          delete newTimers[taskId];
          return newTimers;
        });
        setElapsedTimes(prev => {
          const newTimes = { ...prev };
          delete newTimes[taskId];
          return newTimes;
        });
        await fetchData();
        if (onDataChange) onDataChange();
      }
    } catch (err) {
      console.error('Error stopping timer:', err);
    }
  };

  const formatElapsedTime = (startTime) => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const hours = Math.floor(elapsed / 3600);
    const minutes = Math.floor((elapsed % 3600) / 60);
    const seconds = elapsed % 60;
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Update timer displays every second
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedTimes(prev => {
        const newTimes = { ...prev };
        Object.keys(runningTimers).forEach(taskId => {
          newTimes[taskId] = formatElapsedTime(runningTimers[taskId]);
        });
        return newTimes;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [runningTimers]);

  // Initialize running timers from tasks
  useEffect(() => {
    const timers = {};
    tasks.forEach(task => {
      if (task.timerRunning && task.timerStarted) {
        const startTime = moment(task.timerStarted).valueOf();
        timers[task.id] = startTime;
      }
    });
    setRunningTimers(timers);
  }, [tasks]);

  const handleAddNewPod = async () => {
    try {
      const result = await handleApiCall(
        () => apiClient.post('/api/pods/add-new', { 
          podName: newPodForm.podId || undefined,
          modalId: newPodForm.modalId,
          inspectionDate: newPodForm.inspectionDate,
          completionDate: newPodForm.completionDate
        }),
        'Adding new pod'
      );
      
      if (result.success && result.data.success) {
        await fetchData();
        setShowAddPod(false);
        setNewPodForm({
          podId: '',
          modalId: '',
          inspectionDate: moment().add(34, 'days').format('YYYY-MM-DD'),
          completionDate: moment().add(29, 'days').format('YYYY-MM-DD')
        });
        setSelectedPod(result.data.pod.id);
        
        if (onDataChange) {
          onDataChange();
        }
      }
    } catch (err) {
      console.error('Error adding new pod:', err);
      alert('Failed to add new pod');
    }
  };

  const handleDeletePod = async () => {
    try {
      const result = await handleApiCall(
        () => apiClient.delete(`/api/pods/${podToDelete}`),
        'Deleting pod'
      );
      
      if (result.success) {
        await fetchData();
      } else {
        console.error('Failed to delete pod:', result.error);
        alert('Failed to delete pod. Please try again.');
        return;
      }
      setShowDeletePod(false);
      setPodToDelete(null);
      
      // Select first available pod
      if (pods.length > 1) {
        const remainingPods = pods.filter(p => p.id !== podToDelete);
        setSelectedPod(remainingPods[0]?.id || 'Pod A1');
      }
      
      if (onDataChange) {
        onDataChange();
      }
    } catch (err) {
      console.error('Error deleting pod:', err);
      alert('Failed to delete pod');
    }
  };

  const toggleNotes = (taskId) => {
    setExpandedNotes(prev => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  };

  const handleNotesChange = (taskId, notes) => {
    setEditingNotes(prev => ({
      ...prev,
      [taskId]: notes
    }));
  };

  const saveNotes = async (taskId) => {
    try {
      const notes = editingNotes[taskId] || '';
      const result = await handleApiCall(
        () => apiClient.put(`/api/detailed-tasks/${taskId}`, { notes }),
        'Saving notes'
      );
      
      if (result.success) {
        await fetchData();
        // Keep notes expanded after save
      } else {
        console.error('Failed to save notes:', result.error);
        alert('Failed to save notes. Please try again.');
      }
    } catch (err) {
      console.error('Error saving notes:', err);
      alert('Failed to save notes');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Complete': return '#28a745';
      case 'In Progress': return '#ffc107';
      case 'Pending': return '#6c757d';
      default: return '#6c757d';
    }
  };

  const getTaskProgress = (podId) => {
    const podTasks = getPodTasks(podId);
    const completed = podTasks.filter(t => t.status === 'Complete').length;
    return { completed, total: podTasks.length, percentage: (completed / podTasks.length) * 100 };
  };

  if (loading) {
    return <div style={{ padding: '20px' }}>Loading...</div>;
  }

  const podTasks = getPodTasks(selectedPod);
  const selectedPodData = pods.find(p => p.id === selectedPod);
  const progress = getTaskProgress(selectedPod);

  return (
    <TabLayout
      icon={<ClipboardList size={28} />}
      title="Quick Task Input"
      description="Select a pod and quickly update task status"
      actions={
        <>
          <SearchBar onPodSelect={(pod) => setSelectedPod(pod.id)} />
          <button
            onClick={() => setShowAddPod(true)}
            style={{
              padding: '12px 24px',
              background: '#28a745',
              color: colors.cardBg,
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
              flexShrink: 0
            }}
          >
            <span style={{ fontSize: '20px' }}>+</span> New Pod
          </button>
        </>
      }
    >

      {/* Add New Pod Modal */}
      {showAddPod && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: colors.cardBg,
            padding: '30px',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            minWidth: '500px'
          }}>
            <h3 style={{ marginTop: 0, color: colors.textPrimary }}>Add New Pod</h3>
            <p style={{ color: colors.textSecondary, marginBottom: '20px' }}>
              Pod will be added to Station 1 on the next available line (alternates A/B)
            </p>
            
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>
                Pod ID
              </label>
              <input
                type="text"
                placeholder="e.g., Pod A4 (auto-generated if empty)"
                value={newPodForm.podId}
                onChange={(e) => setNewPodForm({...newPodForm, podId: e.target.value})}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: `2px solid ${colors.border}`,
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>
                Modal ID
              </label>
              <input
                type="text"
                placeholder="e.g., MOD-001"
                value={newPodForm.modalId}
                onChange={(e) => setNewPodForm({...newPodForm, modalId: e.target.value})}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: `2px solid ${colors.border}`,
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>
                Inspection Date
              </label>
              <input
                type="date"
                value={newPodForm.inspectionDate}
                onChange={(e) => setNewPodForm({...newPodForm, inspectionDate: e.target.value})}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: `2px solid ${colors.border}`,
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>
                Completion Date
              </label>
              <input
                type="date"
                value={newPodForm.completionDate}
                onChange={(e) => setNewPodForm({...newPodForm, completionDate: e.target.value})}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: `2px solid ${colors.border}`,
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowAddPod(false);
                  setNewPodForm({
                    podId: '',
                    modalId: '',
                    inspectionDate: moment().add(34, 'days').format('YYYY-MM-DD'),
                    completionDate: moment().add(29, 'days').format('YYYY-MM-DD')
                  });
                }}
                style={{
                  padding: '10px 20px',
                  background: '#6c757d',
                  color: colors.cardBg,
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleAddNewPod}
                style={{
                  padding: '10px 20px',
                  background: '#28a745',
                  color: colors.cardBg,
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                Add Pod
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pod Selector with Horizontal Scroll */}
      <div style={{ 
        background: colors.cardBg, 
        padding: '20px', 
        borderRadius: '8px',
        border: `1px solid ${colors.border}`,
        marginBottom: '20px'
      }}>
        <div style={{ 
          display: 'flex', 
          gap: '10px', 
          overflowX: 'auto',
          paddingBottom: '10px',
          marginBottom: '15px'
        }}>
          {pods.map(pod => {
            const podProgress = getTaskProgress(pod.id);
            return (
              <div key={pod.id} style={{ position: 'relative', flexShrink: 0 }}>
                <button
                  onClick={() => setSelectedPod(pod.id)}
                  style={{
                    padding: '15px 25px',
                    background: selectedPod === pod.id ? colors.primary : colors.cardBg,
                    color: selectedPod === pod.id ? 'white' : colors.textPrimary,
                    border: `2px solid ${selectedPod === pod.id ? colors.primary : colors.border}`,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.2s ease',
                    minWidth: '150px',
                    width: '100%'
                  }}
                >
                  <div>{pod.id}</div>
                  <div style={{ fontSize: '12px', marginTop: '5px', opacity: 0.9 }}>
                    {podProgress.completed}/{podProgress.total} tasks
                  </div>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setPodToDelete(pod.id);
                    setShowDeletePod(true);
                  }}
                  style={{
                    position: 'absolute',
                    top: '5px',
                    right: '5px',
                    background: '#dc3545',
                    color: colors.cardBg,
                    border: 'none',
                    borderRadius: '4px',
                    width: '24px',
                    height: '24px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 0
                  }}
                  title="Delete pod"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>

        {selectedPodData && (
          <div style={{
            display: 'flex',
            gap: '20px',
            padding: '15px',
            background: colors.borderLight,
            borderRadius: '6px'
          }}>
            <div>
              <div style={{ fontSize: '12px', color: colors.textSecondary }}>Inspection Date</div>
              <div style={{ fontWeight: 'bold', fontSize: '16px' }}>
                {moment(selectedPodData.inspectionDate).format('MMM DD, YYYY')}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: colors.textSecondary }}>Days Until Inspection</div>
              <div style={{ fontWeight: 'bold', fontSize: '16px' }}>
                {moment(selectedPodData.inspectionDate).diff(moment(), 'days')} days
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '12px', color: colors.textSecondary, marginBottom: '5px' }}>Progress</div>
              <div style={{ background: colors.borderLight, borderRadius: '10px', height: '20px', overflow: 'hidden' }}>
                <div style={{ 
                  background: colors.success,
                  width: `${progress.percentage}%`,
                  height: '100%',
                  transition: 'width 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '11px',
                  fontWeight: 'bold'
                }}>
                  {Math.round(progress.percentage)}%
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Task List - Organized by Station and Day */}
      <div style={{
        background: colors.cardBg,
        borderRadius: '8px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        overflow: 'hidden'
      }}>
        <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
          {/* Group tasks by station */}
          {[1, 2, 3, 4, 5].map(stationNum => {
            const stationKey = `Station ${stationNum}`;
            const stationTasks = podTasks.filter(t => t.station === stationKey);
            
            if (stationTasks.length === 0) return null;
            
            // Group by day
            const day1Tasks = stationTasks.filter(t => t.stationDay === 'Day 1');
            const day2Tasks = stationTasks.filter(t => t.stationDay === 'Day 2');
            
            return (
              <div key={stationKey} style={{ marginBottom: '20px' }}>
                {/* Station Header */}
                <div style={{
                  padding: '16px 20px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '18px',
                  borderBottom: `3px solid ${colors.primaryHover}`
                }}>
                  🏗️ {stationKey}
                </div>
                
                {/* Day 1 Tasks */}
                {day1Tasks.length > 0 && (
                  <div>
                    <div style={{
                      padding: '12px 20px',
                      background: '#e7f3ff',
                      fontWeight: '600',
                      fontSize: '14px',
                      color: colors.textPrimary,
                      borderBottom: `2px solid ${colors.border}`
                    }}>
                      📅 Day 1
                    </div>
                    {day1Tasks.map((task, index) => (
            <React.Fragment key={task.id}>
              <div 
                style={{ 
                padding: '15px 20px',
                borderBottom: `1px solid ${colors.borderLight}`,
                display: 'grid',
                gridTemplateColumns: '50px 1fr 150px 100px 120px 200px',
                gap: '15px',
                alignItems: 'center',
                background: task.status === 'Complete' ? 'rgba(16, 185, 129, 0.05)' : colors.cardBg,
                opacity: updating === task.id ? 0.6 : 1,
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{ fontWeight: 'bold', color: colors.textSecondary }}>
                {task.sequence}
              </div>
              
              <div>
                <div style={{ fontWeight: '600', marginBottom: '3px' }}>
                  {task.taskName}
                </div>
                <div style={{ fontSize: '11px', color: colors.textSecondary }}>
                  {task.station} {task.stationDay && `• ${task.stationDay}`} • {task.category}
                </div>
              </div>

              <div style={{ fontSize: '13px' }}>
                {task.assignee}
              </div>

              <div style={{ fontSize: '13px' }}>
                {moment(task.targetDate).format('MM/DD')}
              </div>

              <div style={{ fontSize: '11px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div>Est: {task.estimatedMinutes}m</div>
                <div style={{ color: colors.success, fontWeight: '600' }}>
                  Act: {task.actualHours || 0}h {task.actualMinutes || 0}m
                </div>
                {runningTimers[task.id] && (
                  <div style={{ color: colors.danger, fontWeight: '600' }}>
                    ⏱️ {elapsedTimes[task.id] || '0:00:00'}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '5px', justifyContent: 'center', flexWrap: 'wrap' }}>
                {task.status === 'In Progress' && (
                  runningTimers[task.id] ? (
                    <button
                      onClick={() => stopTimer(task.id)}
                      style={{
                        padding: '6px 12px',
                        background: '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: '600'
                      }}
                    >
                      ⏸️ Stop
                    </button>
                  ) : (
                    <button
                      onClick={() => startTimer(task.id)}
                      style={{
                        padding: '6px 12px',
                        background: '#17a2b8',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: '600'
                      }}
                    >
                      ▶️ Timer
                    </button>
                  )
                )}
                
                {task.status !== 'Pending' && (
                  <button
                    onClick={() => handleQuickStatusUpdate(task.id, 'Pending')}
                    disabled={updating === task.id}
                    style={{
                      padding: '6px 12px',
                      background: '#6c757d',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: updating === task.id ? 'not-allowed' : 'pointer',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    Reset
                  </button>
                )}
                
                {task.status === 'Pending' && (
                  <button
                    onClick={() => handleQuickStatusUpdate(task.id, 'In Progress')}
                    disabled={updating === task.id}
                    style={{
                      padding: '6px 12px',
                      background: '#ffc107',
                      color: '#000',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: updating === task.id ? 'not-allowed' : 'pointer',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    Start
                  </button>
                )}

                {task.status === 'In Progress' && (
                  <button
                    onClick={() => handleQuickStatusUpdate(task.id, 'Complete')}
                    disabled={updating === task.id}
                    style={{
                      padding: '6px 12px',
                      background: '#28a745',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: updating === task.id ? 'not-allowed' : 'pointer',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    Complete
                  </button>
                )}

                {task.status === 'Complete' && (
                  <div style={{
                    padding: '6px 12px',
                    background: '#28a745',
                    color: 'white',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}>
                    ✓ Done
                  </div>
                )}
                
                <button
                  onClick={() => {
                    toggleNotes(task.id);
                    if (!editingNotes[task.id]) {
                      setEditingNotes(prev => ({ ...prev, [task.id]: task.notes || '' }));
                    }
                  }}
                  style={{
                    padding: '6px 12px',
                    background: expandedNotes[task.id] ? '#667eea' : '#e9ecef',
                    color: expandedNotes[task.id] ? 'white' : '#495057',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}
                  title="Add/View Notes"
                >
                  📝 {task.notes ? 'Notes' : 'Add Note'}
                </button>
              </div>
            </div>
            
            {/* Expandable Notes Section */}
            {expandedNotes[task.id] && (
              <div style={{
                padding: '15px 20px',
                background: colors.borderLight,
                borderBottom: `1px solid ${colors.border}`
              }}>
                <div style={{ marginBottom: '8px', fontWeight: '600', color: colors.textPrimary }}>
                  📝 Task Notes
                </div>
                <textarea
                  value={editingNotes[task.id] || ''}
                  onChange={(e) => handleNotesChange(task.id, e.target.value)}
                  placeholder="Add notes about this task (e.g., materials needed, issues encountered, special instructions...)"
                  style={{
                    width: '100%',
                    minHeight: '80px',
                    padding: '10px',
                    border: `2px solid ${colors.border}`,
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    marginBottom: '10px'
                  }}
                />
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => saveNotes(task.id)}
                    style={{
                      padding: '8px 16px',
                      background: colors.primary,
                      color: colors.cardBg,
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                  >
                    Save Notes
                  </button>
                  <button
                    onClick={() => toggleNotes(task.id)}
                    style={{
                      padding: '8px 16px',
                      background: '#6c757d',
                      color: colors.cardBg,
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
            </React.Fragment>
                    ))}
                  </div>
                )}
                
                {/* Day 2 Tasks */}
                {day2Tasks.length > 0 && (
                  <div>
                    <div style={{
                      padding: '12px 20px',
                      background: '#fff3cd',
                      fontWeight: '600',
                      fontSize: '14px',
                      color: colors.textPrimary,
                      borderBottom: `2px solid ${colors.border}`
                    }}>
                      📅 Day 2
                    </div>
                    {day2Tasks.map((task, index) => (
            <React.Fragment key={task.id}>
              <div 
                style={{ 
                padding: '15px 20px',
                borderBottom: `1px solid ${colors.borderLight}`,
                display: 'grid',
                gridTemplateColumns: '50px 1fr 150px 100px 120px 200px',
                gap: '15px',
                alignItems: 'center',
                background: task.status === 'Complete' ? 'rgba(16, 185, 129, 0.05)' : colors.cardBg,
                opacity: updating === task.id ? 0.6 : 1,
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{ fontWeight: 'bold', color: colors.textSecondary }}>
                {task.sequence}
              </div>
              
              <div>
                <div style={{ fontWeight: '600', marginBottom: '3px' }}>
                  {task.taskName}
                </div>
                <div style={{ fontSize: '11px', color: colors.textSecondary }}>
                  {task.station} {task.stationDay && `• ${task.stationDay}`} • {task.category}
                </div>
              </div>

              <div style={{ fontSize: '13px' }}>
                {task.assignee}
              </div>

              <div style={{ fontSize: '13px' }}>
                {moment(task.targetDate).format('MM/DD')}
              </div>

              <div style={{ fontSize: '11px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div>Est: {task.estimatedMinutes}m</div>
                <div style={{ color: colors.success, fontWeight: '600' }}>
                  Act: {task.actualHours || 0}h {task.actualMinutes || 0}m
                </div>
                {runningTimers[task.id] && (
                  <div style={{ color: colors.danger, fontWeight: '600' }}>
                    ⏱️ {elapsedTimes[task.id] || '0:00:00'}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '5px', justifyContent: 'center', flexWrap: 'wrap' }}>
                {task.status === 'In Progress' && (
                  runningTimers[task.id] ? (
                    <button
                      onClick={() => stopTimer(task.id)}
                      style={{
                        padding: '6px 12px',
                        background: '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: '600'
                      }}
                    >
                      ⏸️ Stop
                    </button>
                  ) : (
                    <button
                      onClick={() => startTimer(task.id)}
                      style={{
                        padding: '6px 12px',
                        background: '#17a2b8',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: '600'
                      }}
                    >
                      ▶️ Timer
                    </button>
                  )
                )}
                
                {task.status !== 'Pending' && (
                  <button
                    onClick={() => handleQuickStatusUpdate(task.id, 'Pending')}
                    disabled={updating === task.id}
                    style={{
                      padding: '6px 12px',
                      background: '#6c757d',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: updating === task.id ? 'not-allowed' : 'pointer',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    Reset
                  </button>
                )}
                
                {task.status === 'Pending' && (
                  <button
                    onClick={() => handleQuickStatusUpdate(task.id, 'In Progress')}
                    disabled={updating === task.id}
                    style={{
                      padding: '6px 12px',
                      background: '#ffc107',
                      color: '#000',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: updating === task.id ? 'not-allowed' : 'pointer',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    Start
                  </button>
                )}

                {task.status === 'In Progress' && (
                  <button
                    onClick={() => handleQuickStatusUpdate(task.id, 'Complete')}
                    disabled={updating === task.id}
                    style={{
                      padding: '6px 12px',
                      background: '#28a745',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: updating === task.id ? 'not-allowed' : 'pointer',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    Complete
                  </button>
                )}

                {task.status === 'Complete' && (
                  <div style={{
                    padding: '6px 12px',
                    background: '#28a745',
                    color: 'white',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}>
                    ✓ Done
                  </div>
                )}
                
                <button
                  onClick={() => {
                    toggleNotes(task.id);
                    if (!editingNotes[task.id]) {
                      setEditingNotes(prev => ({ ...prev, [task.id]: task.notes || '' }));
                    }
                  }}
                  style={{
                    padding: '6px 12px',
                    background: expandedNotes[task.id] ? '#667eea' : '#e9ecef',
                    color: expandedNotes[task.id] ? 'white' : '#495057',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}
                  title="Add/View Notes"
                >
                  📝 {task.notes ? 'Notes' : 'Add Note'}
                </button>
              </div>
            </div>
            
            {/* Expandable Notes Section */}
            {expandedNotes[task.id] && (
              <div style={{
                padding: '15px 20px',
                background: colors.borderLight,
                borderBottom: `1px solid ${colors.border}`
              }}>
                <div style={{ marginBottom: '8px', fontWeight: '600', color: colors.textPrimary }}>
                  📝 Task Notes
                </div>
                <textarea
                  value={editingNotes[task.id] || ''}
                  onChange={(e) => handleNotesChange(task.id, e.target.value)}
                  placeholder="Add notes about this task (e.g., materials needed, issues encountered, special instructions...)"
                  style={{
                    width: '100%',
                    minHeight: '80px',
                    padding: '10px',
                    border: `2px solid ${colors.border}`,
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    marginBottom: '10px'
                  }}
                />
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => saveNotes(task.id)}
                    style={{
                      padding: '8px 16px',
                      background: colors.primary,
                      color: colors.cardBg,
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                  >
                    Save Notes
                  </button>
                  <button
                    onClick={() => toggleNotes(task.id)}
                    style={{
                      padding: '8px 16px',
                      background: '#6c757d',
                      color: colors.cardBg,
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
            </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Delete Pod Confirmation Modal */}
      {showDeletePod && (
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
            color: colors.cardBg
          }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '600' }}>
              {podToDelete}
            </h3>
            <p style={{ margin: '0 0 24px 0', color: colors.textTertiary, fontSize: '14px' }}>
              Are you sure you want to delete this pod? All associated tasks will be removed.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowDeletePod(false);
                  setPodToDelete(null);
                }}
                style={{
                  padding: '8px 16px',
                  background: '#4a5568',
                  color: colors.cardBg,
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
                onClick={handleDeletePod}
                style={{
                  padding: '8px 16px',
                  background: colors.primary,
                  color: colors.cardBg,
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
    </TabLayout>
  );
};

export default QuickTaskInput;
