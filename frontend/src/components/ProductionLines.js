import React, { useState, useEffect } from 'react';
import { Factory, CheckCircle2, AlertTriangle, RefreshCw, ClipboardList, Package } from 'lucide-react';
import apiClient, { handleApiCall } from '../utils/apiClient';
import moment from 'moment';
import { useTheme } from '../contexts/ThemeContext';
import { PodCardSkeleton } from './SkeletonLoader';
import { TabLayout } from './TabLayout';

const ProductionLines = ({ refreshTrigger }) => {
  const { colors } = useTheme();
  const [pods, setPods] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [draggedPod, setDraggedPod] = useState(null);
  const [offlineTaskStatus, setOfflineTaskStatus] = useState({});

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
        setError(null);
        
        // Fetch offline task status for all pods
        await fetchOfflineTaskStatus(podsResult.data);
      } else {
        setError(podsResult.error || tasksResult.error || 'Failed to load data');
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load production lines data');
    } finally {
      setLoading(false);
    }
  };

  const fetchOfflineTaskStatus = async (podsList) => {
    try {
      const statusPromises = podsList.map(pod =>
        handleApiCall(() => apiClient.get(`/api/offline-tasks/pod/${pod.id}`), 'Loading offline task status')
      );
      
      const results = await Promise.all(statusPromises);
      const statusMap = {};
      
      podsList.forEach((pod, index) => {
        if (results[index].success && results[index].data) {
          statusMap[pod.id] = {
            count: results[index].data.count || 0,
            completedCount: results[index].data.completedCount || 0,
            allComplete: results[index].data.allComplete || false,
            readyForProduction: results[index].data.readyForProduction || false
          };
        } else {
          // Default to ready if no offline tasks
          statusMap[pod.id] = {
            count: 0,
            completedCount: 0,
            allComplete: true,
            readyForProduction: true
          };
        }
      });
      
      setOfflineTaskStatus(statusMap);
    } catch (err) {
      console.error('Error fetching offline task status:', err);
    }
  };

  // Get pod's current station (now stored directly on pod)
  const getPodStation = (pod) => {
    return pod.currentStation || null;
  };

  // Group pods by line and station, and get queued/completed pods
  const getLineStations = () => {
    const lineA = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    const lineB = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    const queuedPods = [];
    const completedPods = [];
    
    pods.forEach(pod => {
      const station = getPodStation(pod);
      
      // Completed pods
      if (pod.status === 'Complete') {
        completedPods.push(pod);
      }
      // Pods on production lines
      else if (station && pod.line) {
        if (pod.line === 'A') {
          lineA[station].push(pod);
        } else if (pod.line === 'B') {
          lineB[station].push(pod);
        }
      }
      // Queued pods (not assigned)
      else if (!station || !pod.line || pod.status === 'Queued') {
        queuedPods.push(pod);
      }
    });
    
    return { lineA, lineB, queuedPods, completedPods };
  };

  // Get status color based on podStatus from backend
  const getStatusColor = (podStatus) => {
    switch (podStatus) {
      case 'on-schedule':
        return { bg: '#e8f5e9', border: '#4caf50', text: '#2e7d32' };
      case 'in-progress':
        return { bg: '#e3f2fd', border: '#2196f3', text: '#1565c0' };
      case 'impacted':
        return { bg: '#fff3cd', border: '#ffc107', text: '#856404' };
      case 'behind-schedule':
        return { bg: '#ffebee', border: '#f44336', text: '#c62828' };
      case 'pending':
        return { bg: '#f5f5f5', border: '#9e9e9e', text: '#666' };
      default:
        return { bg: '#ffffff', border: '#ddd', text: '#666' };
    }
  };

  // Map task sequence to station (rough estimate based on task types)
  const getStationForTask = (sequence) => {
    if (sequence <= 5) return 1;  // Early tasks (electrical, drywall, waterproof)
    if (sequence <= 13) return 2; // Mid tasks (tile, vanity, plumbing)
    if (sequence <= 18) return 3; // Paint tasks
    if (sequence <= 23) return 4; // Additional work
    return 5; // Final tasks and QC
  };

  const getDaysUntilInspection = (inspectionDate) => {
    return moment(inspectionDate).diff(moment(), 'days');
  };

  const getPodTaskProgress = (podId) => {
    const podTasks = tasks.filter(t => t.podId === podId);
    const completed = podTasks.filter(t => t.status === 'Complete').length;
    const inProgress = podTasks.filter(t => t.status === 'In Progress').length;
    const total = podTasks.length;
    
    return { completed, inProgress, total };
  };

  const getProgressColor = (completed, total) => {
    const percentage = (completed / total) * 100;
    if (percentage >= 75) return '#28a745'; // Green
    if (percentage >= 50) return '#ffc107'; // Yellow
    if (percentage >= 25) return '#fd7e14'; // Orange
    return '#dc3545'; // Red
  };

  // Drag and Drop Handlers
  const handleDragStart = (e, pod) => {
    setDraggedPod(pod);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e, line, station) => {
    e.preventDefault();
    
    if (!draggedPod) return;

    // Check if pod has completed offline tasks before allowing movement to production
    const offlineStatus = offlineTaskStatus[draggedPod.id];
    if (offlineStatus && !offlineStatus.readyForProduction) {
      alert(
        `⚠️ Cannot move ${draggedPod.id} to production line!\n\n` +
        `Offline tasks must be completed first.\n` +
        `Progress: ${offlineStatus.completedCount}/${offlineStatus.count} tasks complete\n\n` +
        `Please complete all offline tasks in the "Offline Tasks" tab before moving to production.`
      );
      setDraggedPod(null);
      return;
    }

    try {
      const result = await handleApiCall(
        () => apiClient.post(`/api/pods/${draggedPod.id}/move`, { line, station }),
        `Moving ${draggedPod.id} to Line ${line} Station ${station}`
      );

      if (result.success) {
        fetchData(); // Refresh data
      }
    } catch (error) {
      console.error('Failed to move pod:', error);
    } finally {
      setDraggedPod(null);
    }
  };

  const handleDropToQueue = async (e) => {
    e.preventDefault();
    
    if (!draggedPod) return;

    try {
      const result = await handleApiCall(
        () => apiClient.post(`/api/pods/${draggedPod.id}/remove-from-line`),
        `Moving ${draggedPod.id} back to queue`
      );

      if (result.success) {
        fetchData(); // Refresh data
      }
    } catch (error) {
      console.error('Failed to move pod to queue:', error);
    } finally {
      setDraggedPod(null);
    }
  };

  const handleDropToCompleted = async (e) => {
    e.preventDefault();
    
    if (!draggedPod) return;

    try {
      const result = await handleApiCall(
        () => apiClient.post(`/api/pods/${draggedPod.id}/complete`),
        `Marking ${draggedPod.id} as complete`
      );

      if (result.success) {
        fetchData(); // Refresh data
      }
    } catch (error) {
      console.error('Failed to complete pod:', error);
    } finally {
      setDraggedPod(null);
    }
  };

  if (loading) {
    return <div style={{ padding: '20px' }}><PodCardSkeleton count={5} theme={colors} /></div>;
  }

  if (error) {
    return <div style={{ padding: '20px', color: colors.danger }}>{error}</div>;
  }

  const { lineA, lineB, queuedPods, completedPods } = getLineStations();

  return (
    <TabLayout
      icon={<Factory size={28} />}
      title="Production Lines"
      description="Manage pods across production lines and stations"
    >

      {/* Line A */}
      <div style={{ marginBottom: '40px' }}>
        <h3 style={{
          background: colors.primary,
          color: colors.cardBg,
          padding: '12px 20px',
          borderRadius: '8px 8px 0 0',
          margin: 0
        }}>
          Line A
        </h3>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(5, 1fr)', 
          gap: '15px',
          background: colors.cardBg,
          padding: '20px',
          borderRadius: '0 0 8px 8px',
          border: `1px solid ${colors.border}`
        }}>
          {[1, 2, 3, 4, 5].map(station => (
            <div 
              key={`A-${station}`} 
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, 'A', station)}
              style={{
              background: colors.borderLight,
              border: `2px dashed ${colors.border}`,
              borderRadius: '8px',
              padding: '15px',
              minHeight: '150px',
              transition: 'all 0.3s ease',
              cursor: draggedPod ? 'copy' : 'default'
            }}>
              <div style={{ 
                fontWeight: 'bold', 
                fontSize: '16px', 
                marginBottom: '10px',
                color: colors.textPrimary,
                borderBottom: `2px solid ${colors.border}`,
                paddingBottom: '8px'
              }}>
                Station {station}
              </div>
              
              {lineA[station].length === 0 ? (
                <div style={{ 
                  color: colors.textTertiary, 
                  fontStyle: 'italic', 
                  fontSize: '14px',
                  marginTop: '20px',
                  textAlign: 'center'
                }}>
                  Empty
                </div>
              ) : (
                lineA[station].map(pod => {
                  const progress = getPodTaskProgress(pod.id);
                  const progressColor = getProgressColor(progress.completed, progress.total);
                  const statusColors = getStatusColor(pod.podStatus);
                  
                  return (
                    <div 
                      key={pod.id} 
                      draggable
                      onDragStart={(e) => handleDragStart(e, pod)}
                      style={{
                      background: statusColors.bg,
                      border: `2px solid ${statusColors.border}`,
                      borderRadius: '6px',
                      padding: '10px',
                      marginBottom: '8px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                      cursor: 'move'
                    }}>
                      <div style={{ fontWeight: 'bold', color: colors.primary, marginBottom: '4px' }}>
                        {pod.id}
                      </div>
                      <div style={{ fontSize: '12px', color: colors.textSecondary, marginBottom: '4px' }}>
                        Inspection: {moment(pod.inspectionDate).format('MM/DD')}
                      </div>
                      <div style={{ fontSize: '11px', color: colors.textTertiary, marginBottom: '6px' }}>
                        {getDaysUntilInspection(pod.inspectionDate)} days
                      </div>
                      
                      {/* Progress Bar */}
                      <div style={{ marginBottom: '4px' }}>
                        <div style={{ 
                          background: colors.borderLight, 
                          borderRadius: '10px', 
                          height: '6px',
                          overflow: 'hidden'
                        }}>
                          <div style={{ 
                            background: progressColor,
                            width: `${(progress.completed / progress.total) * 100}%`,
                            height: '100%',
                            transition: 'width 0.3s ease'
                          }} />
                        </div>
                      </div>
                      
                      {/* Task Status */}
                      <div style={{ fontSize: '10px', color: colors.textSecondary, display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}><CheckCircle2 size={12} /> {progress.completed}</div>
                        <span>•</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}><RefreshCw size={12} /> {progress.inProgress}</div>
                        <span>•</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}><ClipboardList size={12} /> {progress.total}</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Line B */}
      <div style={{ marginBottom: '40px' }}>
        <h3 style={{
          background: colors.primaryHover,
          color: colors.cardBg,
          padding: '12px 20px',
          borderRadius: '8px 8px 0 0',
          margin: 0
        }}>
          Line B
        </h3>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(5, 1fr)', 
          gap: '15px',
          background: colors.cardBg,
          padding: '20px',
          borderRadius: '0 0 8px 8px',
          border: `1px solid ${colors.border}`
        }}>
          {[1, 2, 3, 4, 5].map(station => (
            <div 
              key={`B-${station}`} 
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, 'B', station)}
              style={{
              background: colors.borderLight,
              border: `2px dashed ${colors.border}`,
              borderRadius: '8px',
              padding: '15px',
              minHeight: '150px',
              transition: 'all 0.3s ease',
              cursor: draggedPod ? 'copy' : 'default'
            }}>
              <div style={{ 
                fontWeight: 'bold', 
                fontSize: '16px', 
                marginBottom: '10px',
                color: colors.textPrimary,
                borderBottom: `2px solid ${colors.border}`,
                paddingBottom: '8px'
              }}>
                Station {station}
              </div>
              
              {lineB[station].length === 0 ? (
                <div style={{ 
                  color: colors.textTertiary, 
                  fontStyle: 'italic', 
                  fontSize: '14px',
                  marginTop: '20px',
                  textAlign: 'center'
                }}>
                  Empty
                </div>
              ) : (
                lineB[station].map(pod => {
                  const progress = getPodTaskProgress(pod.id);
                  const progressColor = getProgressColor(progress.completed, progress.total);
                  const statusColors = getStatusColor(pod.podStatus);
                  
                  return (
                    <div 
                      key={pod.id} 
                      draggable
                      onDragStart={(e) => handleDragStart(e, pod)}
                      style={{
                      background: statusColors.bg,
                      border: `2px solid ${statusColors.border}`,
                      borderRadius: '6px',
                      padding: '10px',
                      marginBottom: '8px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                      cursor: 'move'
                    }}>
                      <div style={{ fontWeight: 'bold', color: colors.primaryHover, marginBottom: '4px' }}>
                        {pod.id}
                      </div>
                      <div style={{ fontSize: '12px', color: colors.textSecondary, marginBottom: '4px' }}>
                        Inspection: {moment(pod.inspectionDate).format('MM/DD')}
                      </div>
                      <div style={{ fontSize: '11px', color: colors.textTertiary, marginBottom: '6px' }}>
                        {getDaysUntilInspection(pod.inspectionDate)} days
                      </div>
                      
                      {/* Progress Bar */}
                      <div style={{ marginBottom: '4px' }}>
                        <div style={{ 
                          background: colors.borderLight, 
                          borderRadius: '10px', 
                          height: '6px',
                          overflow: 'hidden'
                        }}>
                          <div style={{ 
                            background: progressColor,
                            width: `${(progress.completed / progress.total) * 100}%`,
                            height: '100%',
                            transition: 'width 0.3s ease'
                          }} />
                        </div>
                      </div>
                      
                      {/* Task Status */}
                      <div style={{ fontSize: '10px', color: colors.textSecondary, display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}><CheckCircle2 size={12} /> {progress.completed}</div>
                        <span>•</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}><RefreshCw size={12} /> {progress.inProgress}</div>
                        <span>•</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}><ClipboardList size={12} /> {progress.total}</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Pod Queue Section */}
      <div style={{ marginBottom: '40px' }}>
        <h3 style={{
          background: colors.success,
          color: colors.cardBg,
          padding: '12px 20px',
          borderRadius: '8px 8px 0 0',
          margin: 0,
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <Package size={20} /> Pod Queue (Drag to Line A or B, or drag pods back here)
        </h3>
        <div 
          onDragOver={handleDragOver}
          onDrop={handleDropToQueue}
          style={{ 
          background: draggedPod ? 'rgba(16, 185, 129, 0.1)' : colors.cardBg,
          padding: '20px',
          borderRadius: '0 0 8px 8px',
          border: draggedPod ? `3px dashed ${colors.success}` : `1px solid ${colors.border}`,
          minHeight: '100px',
          transition: 'all 0.3s ease'
        }}>
          {queuedPods.length === 0 ? (
            <div style={{ 
              color: colors.textTertiary, 
              fontStyle: 'italic', 
              textAlign: 'center',
              padding: '20px'
            }}>
              No pods in queue. All pods are assigned to production lines.
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px' }}>
              {queuedPods.map(pod => {
                const progress = getPodTaskProgress(pod.id);
                const progressColor = getProgressColor(progress.completed, progress.total);
                const offlineStatus = offlineTaskStatus[pod.id] || { readyForProduction: true, count: 0, completedCount: 0 };
                const isReady = offlineStatus.readyForProduction;
                
                return (
                  <div 
                    key={pod.id} 
                    draggable
                    onDragStart={(e) => handleDragStart(e, pod)}
                    style={{
                      background: colors.cardBg,
                      border: isReady ? `2px solid ${colors.success}` : `2px solid ${colors.warning}`,
                      borderRadius: '6px',
                      padding: '12px',
                      width: '180px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                      cursor: 'move',
                      position: 'relative'
                    }}
                  >
                    <div style={{ fontWeight: 'bold', color: colors.success, marginBottom: '4px' }}>
                      {pod.id}
                    </div>
                    <div style={{ fontSize: '12px', color: colors.textSecondary, marginBottom: '4px' }}>
                      Inspection: {moment(pod.inspectionDate).format('MM/DD')}
                    </div>
                    <div style={{ fontSize: '11px', color: colors.textTertiary, marginBottom: '6px' }}>
                      {getDaysUntilInspection(pod.inspectionDate)} days
                    </div>
                    
                    {/* Progress Bar */}
                    <div style={{ marginBottom: '4px' }}>
                      <div style={{ 
                        background: colors.borderLight, 
                        borderRadius: '10px', 
                        height: '6px',
                        overflow: 'hidden'
                      }}>
                        <div style={{ 
                          background: progressColor,
                          width: `${(progress.completed / progress.total) * 100}%`,
                          height: '100%',
                          transition: 'width 0.3s ease'
                        }} />
                      </div>
                    </div>
                    
                    {/* Task Status */}
                    <div style={{ fontSize: '10px', color: colors.textSecondary }}>
                      ✅ {progress.completed} • 🔄 {progress.inProgress} • 📋 {progress.total}
                    </div>
                    
                    {/* Offline Task Status Badge */}
                    {offlineStatus.count > 0 && (
                      <div style={{
                        marginTop: '8px',
                        padding: '4px 8px',
                        background: isReady ? 'rgba(16, 185, 129, 0.1)' : 'rgba(251, 191, 36, 0.1)',
                        color: isReady ? colors.success : colors.warning,
                        borderRadius: '4px',
                        fontSize: '10px',
                        fontWeight: '600',
                        textAlign: 'center'
                      }}>
                        {isReady ? (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                            <CheckCircle2 size={12} /> Ready for Production
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                            <AlertTriangle size={12} /> Offline: {offlineStatus.completedCount}/{offlineStatus.count}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Completed Pods Section */}
      <div style={{ marginBottom: '40px' }}>
        <h3 style={{
          background: colors.textSecondary,
          color: colors.cardBg,
          padding: '12px 20px',
          borderRadius: '8px 8px 0 0',
          margin: 0,
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <CheckCircle2 size={20} /> Completed Pods (Drag pods here when done with Station 5)
        </h3>
        <div
          onDragOver={handleDragOver}
          onDrop={handleDropToCompleted}
          style={{
          background: draggedPod ? colors.borderLight : colors.cardBg,
          padding: '20px',
          borderRadius: '0 0 8px 8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          minHeight: '100px',
          border: draggedPod ? `3px dashed ${colors.textSecondary}` : 'none',
          transition: 'all 0.3s ease'
        }}>
          {completedPods.length === 0 ? (
            <div style={{
              color: colors.textTertiary,
              fontStyle: 'italic',
              textAlign: 'center',
              padding: '20px'
            }}>
              No completed pods yet. Drag pods here when finished with Station 5.
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px' }}>
              {completedPods.map(pod => {
                const progress = getPodTaskProgress(pod.id);
                const progressColor = getProgressColor(progress.completed, progress.total);
                
                return (
                  <div
                    key={pod.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, pod)}
                    style={{
                      background: colors.cardBg,
                      border: `2px solid ${colors.textSecondary}`,
                      borderRadius: '6px',
                      padding: '12px',
                      width: '180px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                      opacity: 0.8,
                      cursor: 'move'
                    }}
                  >
                    <div style={{ fontWeight: 'bold', color: colors.textSecondary, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {pod.id} <CheckCircle2 size={14} />
                    </div>
                    <div style={{ fontSize: '12px', color: colors.textSecondary, marginBottom: '4px' }}>
                      Inspection: {moment(pod.inspectionDate).format('MM/DD')}
                    </div>
                    <div style={{ fontSize: '11px', color: colors.success, marginBottom: '6px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <CheckCircle2 size={14} /> COMPLETE
                    </div>

                    {/* Progress Bar */}
                    <div style={{ marginBottom: '4px' }}>
                      <div style={{
                        background: colors.borderLight,
                        borderRadius: '10px',
                        height: '6px',
                        overflow: 'hidden'
                      }}>
                        <div style={{
                          background: colors.success,
                          width: '100%',
                          height: '100%'
                        }} />
                      </div>
                    </div>

                    {/* Task Status */}
                    <div style={{ fontSize: '10px', color: colors.textSecondary, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <CheckCircle2 size={12} /> {progress.completed} / {progress.total} tasks
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div style={{
        background: colors.cardBg,
        padding: '20px',
        borderRadius: '8px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <h4 style={{ marginTop: 0, color: colors.textPrimary }}>Status Color Guide</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '15px', marginBottom: '20px' }}>
          <div>
            <div style={{
              background: colors.borderLight,
              padding: '12px',
              borderRadius: '4px',
              border: `2px solid ${colors.border}`,
              marginBottom: '5px',
              fontWeight: 'bold',
              textAlign: 'center',
              color: colors.textSecondary
            }}>
              ⚪ Pending
            </div>
            <div style={{ fontSize: '12px', color: colors.textSecondary, textAlign: 'center' }}>
              No tasks started yet
            </div>
          </div>
          <div>
            <div style={{ 
              background: '#e8f5e9', 
              padding: '12px', 
              borderRadius: '4px',
              border: '2px solid #4caf50',
              marginBottom: '5px',
              fontWeight: 'bold',
              textAlign: 'center',
              color: '#2e7d32'
            }}>
              🟢 On Schedule
            </div>
            <div style={{ fontSize: '12px', color: colors.textSecondary, textAlign: 'center' }}>
              All tasks complete for this station
            </div>
          </div>
          <div>
            <div style={{ 
              background: '#e3f2fd', 
              padding: '12px', 
              borderRadius: '4px',
              border: '2px solid #2196f3',
              marginBottom: '5px',
              fontWeight: 'bold',
              textAlign: 'center',
              color: '#1565c0'
            }}>
              🔵 In Progress
            </div>
            <div style={{ fontSize: '12px', color: colors.textSecondary, textAlign: 'center' }}>
              Day 1 or Day 2 tasks in progress
            </div>
          </div>
          <div>
            <div style={{
              background: '#fff3cd',
              padding: '12px',
              borderRadius: '4px',
              border: '2px solid #ffc107',
              marginBottom: '5px',
              fontWeight: 'bold',
              textAlign: 'center',
              color: '#856404'
            }}>
              🟡 Impacted/Delayed
            </div>
            <div style={{ fontSize: '12px', color: colors.textSecondary, textAlign: 'center' }}>
              Day 1 not complete and it's Day 2+
            </div>
          </div>
          <div>
            <div style={{
              background: '#ffebee',
              padding: '12px',
              borderRadius: '4px',
              border: '2px solid #f44336',
              marginBottom: '5px',
              fontWeight: 'bold',
              textAlign: 'center',
              color: '#c62828'
            }}>
              🔴 Behind Schedule
            </div>
            <div style={{ fontSize: '12px', color: colors.textSecondary, textAlign: 'center' }}>
              Day 2 not complete and it's Day 3+
            </div>
          </div>
        </div>

        <h4 style={{ marginTop: '20px', marginBottom: '10px', color: colors.textPrimary }}>Station Workflow</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' }}>
          <div style={{ fontSize: '12px' }}>
            <div style={{ fontWeight: 'bold', marginBottom: '5px', color: colors.textPrimary }}>Station 1</div>
            <div style={{ color: colors.textSecondary }}>Electrical, Drywall, Waterproofing</div>
          </div>
          <div style={{ fontSize: '12px' }}>
            <div style={{ fontWeight: 'bold', marginBottom: '5px', color: colors.textPrimary }}>Station 2</div>
            <div style={{ color: colors.textSecondary }}>Tile, Vanity, Fixtures, Trim</div>
          </div>
          <div style={{ fontSize: '12px' }}>
            <div style={{ fontWeight: 'bold', marginBottom: '5px', color: colors.textPrimary }}>Station 3</div>
            <div style={{ color: colors.textSecondary }}>Paint, Primer Coats</div>
          </div>
          <div style={{ fontSize: '12px' }}>
            <div style={{ fontWeight: 'bold', marginBottom: '5px', color: colors.textPrimary }}>Station 4</div>
            <div style={{ color: colors.textSecondary }}>Door, Toilet, Caulking</div>
          </div>
          <div style={{ fontSize: '12px' }}>
            <div style={{ fontWeight: 'bold', marginBottom: '5px', color: colors.textPrimary }}>Station 5</div>
            <div style={{ color: colors.textSecondary }}>Final Fixtures, QC</div>
          </div>
        </div>
      </div>
    </TabLayout>
  );
};

export default ProductionLines;
