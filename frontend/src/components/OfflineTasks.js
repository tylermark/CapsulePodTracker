import React, { useState, useEffect } from 'react';
import { Wrench } from 'lucide-react';
import apiClient, { handleApiCall } from '../utils/apiClient';
import moment from 'moment';
import { useTheme } from '../contexts/ThemeContext';
import { TabLayout } from './TabLayout';

const OfflineTasks = ({ refreshTrigger, onDataChange }) => {
  const { colors } = useTheme();
  const [pods, setPods] = useState([]);
  const [offlineTasks, setOfflineTasks] = useState([]);
  const [selectedPod, setSelectedPod] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [runningTimers, setRunningTimers] = useState({});
  const [elapsedTimes, setElapsedTimes] = useState({});

  useEffect(() => {
    fetchData();
  }, [refreshTrigger]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [podsResult, tasksResult] = await Promise.all([
        handleApiCall(() => apiClient.get('/api/pods'), 'Loading pods'),
        handleApiCall(() => apiClient.get('/api/offline-tasks'), 'Loading offline tasks')
      ]);
      
      if (podsResult.success && tasksResult.success) {
        setPods(podsResult.data);
        // Ensure offlineTasks is always an array
        const tasks = tasksResult.data?.tasks || tasksResult.data || [];
        setOfflineTasks(Array.isArray(tasks) ? tasks : []);
        
        // Auto-select first pod with offline tasks
        if (!selectedPod && tasks.length > 0) {
          setSelectedPod(tasks[0].podId);
        }
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Timer functions
  const startTimer = async (taskId) => {
    try {
      const result = await handleApiCall(
        () => apiClient.post(`/api/offline-tasks/${taskId}/start-timer`),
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
        () => apiClient.post(`/api/offline-tasks/${taskId}/stop-timer`),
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

  // Clear timers when switching pods
  useEffect(() => {
    setRunningTimers({});
    setElapsedTimes({});
  }, [selectedPod]);

  // Initialize running timers from tasks (only for selected pod)
  useEffect(() => {
    if (!selectedPod || !Array.isArray(offlineTasks)) return;
    
    const timers = {};
    offlineTasks.forEach(task => {
      // Only initialize timers for the selected pod
      if (task.podId === selectedPod && task.timerRunning && task.timerStarted) {
        const startTime = moment(task.timerStarted).valueOf();
        timers[task.id] = startTime;
      }
    });
    
    setRunningTimers(timers);
  }, [offlineTasks, selectedPod]);

  const handleStatusUpdate = async (taskId, newStatus) => {
    setUpdating(taskId);
    try {
      const task = offlineTasks.find(t => t.id === taskId);
      const updates = {
        ...task,
        status: newStatus
      };

      if (newStatus === 'In Progress' && !task.actualStartDate) {
        updates.actualStartDate = moment().format('YYYY-MM-DD');
      }
      if (newStatus === 'Complete') {
        if (!task.actualStartDate) {
          updates.actualStartDate = moment().format('YYYY-MM-DD');
        }
        updates.actualEndDate = moment().format('YYYY-MM-DD');
        // Don't auto-set estimated time - leave actual time as 0 if not tracked
      }

      const result = await handleApiCall(
        () => apiClient.put(`/api/offline-tasks/${taskId}`, updates),
        'Updating task'
      );
      
      if (result.success) {
        await fetchData();
        if (onDataChange) onDataChange();
      }
    } catch (err) {
      console.error('Error updating task:', err);
    } finally {
      setUpdating(null);
    }
  };

  const getTasksForPod = (podId) => {
    if (!Array.isArray(offlineTasks)) return [];
    return offlineTasks
      .filter(t => t.podId === podId)
      .sort((a, b) => a.order - b.order);
  };

  const getPodsWithOfflineTasks = () => {
    if (!Array.isArray(offlineTasks) || !Array.isArray(pods)) return [];
    const podIds = [...new Set(offlineTasks.map(t => t.podId))];
    return pods.filter(p => podIds.includes(p.id));
  };

  const getPodProgress = (podId) => {
    const tasks = getTasksForPod(podId);
    const completed = tasks.filter(t => t.status === 'Complete').length;
    const total = tasks.length;
    return { completed, total, percentage: total > 0 ? (completed / total) * 100 : 0 };
  };

  const isPodReady = (podId) => {
    const tasks = getTasksForPod(podId);
    return tasks.length > 0 && tasks.every(t => t.status === 'Complete');
  };

  if (loading) {
    return <div style={{ padding: '20px' }}>Loading offline tasks...</div>;
  }

  const podsWithTasks = getPodsWithOfflineTasks();
  const selectedPodTasks = selectedPod ? getTasksForPod(selectedPod) : [];
  const selectedPodData = pods.find(p => p.id === selectedPod);

  return (
    <TabLayout
      icon={<Wrench size={28} />}
      title="Offline Tasks"
      description="Complete these tasks before moving pods to production lines"
    >

      {podsWithTasks.length === 0 ? (
        <div style={{
          background: colors.cardBg,
          padding: '40px',
          borderRadius: '8px',
          textAlign: 'center',
          color: colors.textSecondary,
          border: `1px solid ${colors.border}`
        }}>
          <h3 style={{ color: colors.textPrimary }}>No Offline Tasks</h3>
          <p>Create a new pod to generate offline tasks automatically.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '20px' }}>
          {/* Pod List Sidebar */}
          <div style={{ width: '300px' }}>
            <h3 style={{ marginTop: 0, color: colors.textPrimary }}>Pods</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {podsWithTasks.map(pod => {
                const progress = getPodProgress(pod.id);
                const ready = isPodReady(pod.id);
                
                return (
                  <div
                    key={pod.id}
                    onClick={() => setSelectedPod(pod.id)}
                    style={{
                      background: selectedPod === pod.id ? colors.sidebarBgActive : colors.cardBg,
                      border: `2px solid ${ready ? colors.success : selectedPod === pod.id ? colors.primary : colors.border}`,
                      borderRadius: '8px',
                      padding: '15px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      color: colors.textPrimary
                    }}
                  >
                    <div style={{ 
                      fontWeight: 'bold', 
                      marginBottom: '8px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span>{pod.id}</span>
                      {ready && <span style={{ color: colors.success }}>✓</span>}
                    </div>
                    
                    {pod.inspectionDate && (
                      <div style={{ fontSize: '12px', color: colors.textSecondary, marginBottom: '8px' }}>
                        Inspection: {moment(pod.inspectionDate).format('MM/DD/YYYY')}
                      </div>
                    )}
                    
                    {/* Progress Bar */}
                    <div style={{ marginBottom: '5px' }}>
                      <div style={{ 
                        background: colors.borderLight, 
                        borderRadius: '10px', 
                        height: '8px',
                        overflow: 'hidden'
                      }}>
                        <div style={{ 
                          background: ready ? colors.success : colors.primary,
                          width: `${progress.percentage}%`,
                          height: '100%',
                          transition: 'width 0.3s'
                        }} />
                      </div>
                    </div>
                    
                    <div style={{ fontSize: '11px', color: colors.textSecondary }}>
                      {progress.completed} / {progress.total} tasks complete
                    </div>
                    
                    {ready && (
                      <div style={{
                        marginTop: '8px',
                        padding: '6px',
                        background: 'rgba(16, 185, 129, 0.1)',
                        color: colors.success,
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: '600',
                        textAlign: 'center'
                      }}>
                        ✓ Ready for Production
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Task Details */}
          <div style={{ flex: 1 }}>
            {selectedPod && (
              <>
                <div style={{
                  background: colors.cardBg,
                  padding: '20px',
                  borderRadius: '8px',
                  marginBottom: '20px',
                  border: `1px solid ${colors.border}`
                }}>
                  <h3 style={{ marginTop: 0, color: colors.textPrimary }}>
                    {selectedPod} - Offline Tasks
                  </h3>
                  {selectedPodData && selectedPodData.modalId && (
                    <div style={{ color: colors.textSecondary, fontSize: '14px' }}>
                      Modal: {selectedPodData.modalId}
                    </div>
                  )}
                </div>

                {/* Task List */}
                <div style={{
                  background: colors.cardBg,
                  borderRadius: '8px',
                  border: `1px solid ${colors.border}`,
                  overflow: 'hidden'
                }}>
                  {selectedPodTasks.map((task, index) => (
                    <div
                      key={task.id}
                      style={{
                        padding: '20px',
                        borderBottom: index < selectedPodTasks.length - 1 ? `1px solid ${colors.borderLight}` : 'none',
                        background: task.status === 'Complete' ? 'rgba(59, 130, 246, 0.05)' : colors.cardBg
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                            <span style={{ 
                              background: colors.borderLight, 
                              color: colors.textSecondary,
                              padding: '4px 8px', 
                              borderRadius: '4px',
                              fontSize: '12px',
                              fontWeight: '600'
                            }}>
                              #{task.order}
                            </span>
                            <h4 style={{ margin: 0, color: colors.textPrimary }}>{task.taskName}</h4>
                          </div>
                          
                          <div style={{ fontSize: '13px', color: colors.textSecondary, marginBottom: '10px' }}>
                            {task.category}
                          </div>

                          <div style={{ display: 'flex', gap: '20px', fontSize: '13px', marginBottom: '10px', color: colors.textSecondary }}>
                            <div>
                              <strong>Est:</strong> {task.estimatedHours}h ({task.estimatedMinutes}m)
                            </div>
                            <div style={{ color: colors.success, fontWeight: '600' }}>
                              <strong>Act:</strong> {task.actualHours || 0}h {task.actualMinutes || 0}m
                            </div>
                          </div>

                          {runningTimers[task.id] && (
                            <div style={{ 
                              color: colors.danger, 
                              fontWeight: '600',
                              fontSize: '14px',
                              marginBottom: '10px'
                            }}>
                              ⏱️ Timer: {elapsedTimes[task.id] || '0:00:00'}
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {/* Timer Controls */}
                          {task.status === 'In Progress' && (
                            runningTimers[task.id] ? (
                              <button
                                onClick={() => stopTimer(task.id)}
                                style={{
                                  padding: '8px 16px',
                                  background: colors.danger,
                                  color: colors.cardBg,
                                  border: 'none',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  fontSize: '14px',
                                  fontWeight: '600'
                                }}
                              >
                                ⏸️ Stop Timer
                              </button>
                            ) : (
                              <button
                                onClick={() => startTimer(task.id)}
                                style={{
                                  padding: '8px 16px',
                                  background: colors.info,
                                  color: colors.cardBg,
                                  border: 'none',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  fontSize: '14px',
                                  fontWeight: '600'
                                }}
                              >
                                ▶️ Start Timer
                              </button>
                            )
                          )}

                          {/* Status Controls */}
                          {task.status !== 'Pending' && (
                            <button
                              onClick={() => handleStatusUpdate(task.id, 'Pending')}
                              disabled={updating === task.id}
                              style={{
                                padding: '8px 16px',
                                background: colors.textTertiary,
                                color: colors.cardBg,
                                border: 'none',
                                borderRadius: '4px',
                                cursor: updating === task.id ? 'not-allowed' : 'pointer',
                                fontSize: '14px',
                                fontWeight: '600',
                                opacity: updating === task.id ? 0.6 : 1
                              }}
                            >
                              Reset
                            </button>
                          )}

                          {task.status === 'Pending' && (
                            <button
                              onClick={() => handleStatusUpdate(task.id, 'In Progress')}
                              disabled={updating === task.id}
                              style={{
                                padding: '8px 16px',
                                background: colors.warning,
                                color: colors.textPrimary,
                                border: 'none',
                                borderRadius: '4px',
                                cursor: updating === task.id ? 'not-allowed' : 'pointer',
                                fontSize: '14px',
                                fontWeight: '600',
                                opacity: updating === task.id ? 0.6 : 1
                              }}
                            >
                              Start
                            </button>
                          )}

                          {task.status === 'In Progress' && (
                            <button
                              onClick={() => handleStatusUpdate(task.id, 'Complete')}
                              disabled={updating === task.id}
                              style={{
                                padding: '8px 16px',
                                background: colors.success,
                                color: colors.cardBg,
                                border: 'none',
                                borderRadius: '4px',
                                cursor: updating === task.id ? 'not-allowed' : 'pointer',
                                fontSize: '14px',
                                fontWeight: '600',
                                opacity: updating === task.id ? 0.6 : 1
                              }}
                            >
                              Complete
                            </button>
                          )}

                          {task.status === 'Complete' && (
                            <div style={{
                              padding: '8px 16px',
                              background: 'rgba(16, 185, 129, 0.1)',
                              color: colors.success,
                              borderRadius: '4px',
                              fontSize: '14px',
                              fontWeight: '600'
                            }}>
                              ✓ Complete
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </TabLayout>
  );
};

export default OfflineTasks;
