import React, { useState, useEffect } from 'react';
import axios from 'axios';
import moment from 'moment';

const EnhancedQuickInput = ({ refreshTrigger, onDataChange }) => {
  const [pods, setPods] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedPod, setSelectedPod] = useState('Pod A1');
  const [selectedStation, setSelectedStation] = useState('all');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [selectedTasks, setSelectedTasks] = useState(new Set());
  const [showNotes, setShowNotes] = useState({});
  const [timers, setTimers] = useState({});

  useEffect(() => {
    fetchData();
  }, [refreshTrigger]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [podsResponse, tasksResponse] = await Promise.all([
        axios.get('/api/pods'),
        axios.get('/api/detailed-tasks')
      ]);
      setPods(podsResponse.data);
      setTasks(tasksResponse.data);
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

      if (newStatus === 'In Progress' && !task.actualStartDate) {
        updates.actualStartDate = moment().format('YYYY-MM-DD');
      }
      if (newStatus === 'Complete') {
        if (!task.actualStartDate) {
          updates.actualStartDate = moment().format('YYYY-MM-DD');
        }
        updates.actualEndDate = moment().format('YYYY-MM-DD');
        updates.actualHours = task.estimatedHours;
        updates.actualMinutes = task.estimatedMinutes;
      }

      await axios.put(`/api/detailed-tasks/${taskId}`, updates);
      await fetchData();
      
      if (onDataChange) {
        onDataChange();
      }
    } catch (err) {
      console.error('Error updating task:', err);
    } finally {
      setUpdating(null);
    }
  };

  const handleBulkUpdate = async (newStatus) => {
    if (selectedTasks.size === 0) return;
    
    try {
      const taskIds = Array.from(selectedTasks);
      for (const taskId of taskIds) {
        await handleQuickStatusUpdate(taskId, newStatus);
      }
      setSelectedTasks(new Set());
    } catch (err) {
      console.error('Error bulk updating:', err);
    }
  };

  const handleNoteUpdate = async (taskId, notes) => {
    try {
      const task = tasks.find(t => t.id === taskId);
      await axios.put(`/api/detailed-tasks/${taskId}`, { ...task, notes });
      await fetchData();
      if (onDataChange) onDataChange();
    } catch (err) {
      console.error('Error updating notes:', err);
    }
  };

  const toggleTaskSelection = (taskId) => {
    const newSelected = new Set(selectedTasks);
    if (newSelected.has(taskId)) {
      newSelected.delete(taskId);
    } else {
      newSelected.add(taskId);
    }
    setSelectedTasks(newSelected);
  };

  const getTasksByStation = (podId) => {
    const podTasks = tasks
      .filter(t => t.podId === podId)
      .sort((a, b) => a.sequence - b.sequence);

    const stationGroups = {
      1: { name: 'Station 1', tasks: [], color: '#e3f2fd' },
      2: { name: 'Station 2', tasks: [], color: '#fff3e0' },
      3: { name: 'Station 3', tasks: [], color: '#f3e5f5' },
      4: { name: 'Station 4', tasks: [], color: '#e8f5e9' },
      5: { name: 'Station 5', tasks: [], color: '#fff9c4' }
    };

    podTasks.forEach(task => {
      const station = getStationForTask(task.sequence);
      if (stationGroups[station]) {
        stationGroups[station].tasks.push(task);
      }
    });

    return stationGroups;
  };

  const getStationForTask = (sequence) => {
    if (sequence <= 5) return 1;
    if (sequence <= 13) return 2;
    if (sequence <= 18) return 3;
    if (sequence <= 23) return 4;
    return 5;
  };

  const getStationProgress = (stationTasks) => {
    const completed = stationTasks.filter(t => t.status === 'Complete').length;
    const total = stationTasks.length;
    return { completed, total, percentage: total > 0 ? (completed / total) * 100 : 0 };
  };

  const getAssigneeInitials = (assignee) => {
    if (!assignee) return '?';
    return assignee.split('/').map(name => name.charAt(0)).join('');
  };

  const getAssigneeColor = (assignee) => {
    const colors = {
      'Andrew': '#667eea',
      'Jason': '#764ba2',
      'Anthony': '#f093fb',
      'Electrician': '#ffd700',
      'Everardo': '#4facfe',
      'Insulation': '#43e97b',
      'Loren': '#fa709a',
      'Zach': '#30cfd0'
    };
    
    const firstName = assignee?.split('/')[0] || assignee;
    return colors[firstName] || '#999';
  };

  if (loading) {
    return <div style={{ padding: '20px' }}>Loading...</div>;
  }

  const stationGroups = getTasksByStation(selectedPod);
  const filteredStations = selectedStation === 'all' 
    ? Object.entries(stationGroups)
    : [[selectedStation, stationGroups[selectedStation]]];

  return (
    <div style={{ padding: '20px', maxWidth: '1600px', margin: '0 auto' }}>
      {/* Header with Pod Selector */}
      <div style={{ 
        background: 'white', 
        padding: '20px', 
        borderRadius: '8px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        marginBottom: '20px'
      }}>
        <h2 style={{ margin: '0 0 15px 0' }}>📋 Task Input Dashboard</h2>
        
        {/* Pod Selector */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '15px' }}>
          {pods.map(pod => {
            const podTasks = tasks.filter(t => t.podId === pod.id);
            const completed = podTasks.filter(t => t.status === 'Complete').length;
            const total = podTasks.length;
            
            return (
              <button
                key={pod.id}
                onClick={() => setSelectedPod(pod.id)}
                style={{
                  padding: '15px 25px',
                  background: selectedPod === pod.id ? '#667eea' : 'white',
                  color: selectedPod === pod.id ? 'white' : '#333',
                  border: `3px solid ${selectedPod === pod.id ? '#667eea' : '#ddd'}`,
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '16px',
                  transition: 'all 0.2s ease',
                  flex: '1',
                  minWidth: '180px'
                }}
              >
                <div style={{ fontSize: '18px', marginBottom: '5px' }}>{pod.id}</div>
                <div style={{ fontSize: '13px', opacity: 0.9 }}>
                  Station {pod.currentStation} • {completed}/{total} tasks
                </div>
              </button>
            );
          })}
        </div>

        {/* Station Filter */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <label style={{ fontWeight: '600' }}>Filter by Station:</label>
          <select
            value={selectedStation}
            onChange={(e) => setSelectedStation(e.target.value)}
            style={{
              padding: '10px 15px',
              border: '2px solid #ddd',
              borderRadius: '6px',
              fontSize: '14px',
              cursor: 'pointer'
            }}
          >
            <option value="all">All Stations</option>
            <option value="1">Station 1</option>
            <option value="2">Station 2</option>
            <option value="3">Station 3</option>
            <option value="4">Station 4</option>
            <option value="5">Station 5</option>
          </select>

          {/* Bulk Actions */}
          {selectedTasks.size > 0 && (
            <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
              <span style={{ padding: '10px', fontWeight: '600' }}>
                {selectedTasks.size} selected
              </span>
              <button
                onClick={() => handleBulkUpdate('In Progress')}
                style={{
                  padding: '10px 20px',
                  background: '#ffc107',
                  color: '#000',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                Start All
              </button>
              <button
                onClick={() => handleBulkUpdate('Complete')}
                style={{
                  padding: '10px 20px',
                  background: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                Complete All
              </button>
              <button
                onClick={() => setSelectedTasks(new Set())}
                style={{
                  padding: '10px 20px',
                  background: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                Clear
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Station Groups */}
      {filteredStations.map(([stationNum, station]) => {
        const progress = getStationProgress(station.tasks);
        
        return (
          <div key={stationNum} style={{ marginBottom: '25px' }}>
            <div style={{
              background: 'white',
              borderRadius: '8px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              overflow: 'hidden'
            }}>
              {/* Station Header */}
              <div style={{
                background: station.color,
                padding: '15px 20px',
                borderBottom: '2px solid #ddd',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '20px' }}>{station.name}</h3>
                  <div style={{ fontSize: '13px', color: '#666', marginTop: '5px' }}>
                    {station.tasks.length} tasks • {progress.completed} complete
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#333' }}>
                    {Math.round(progress.percentage)}%
                  </div>
                  <div style={{ 
                    background: '#e0e0e0', 
                    borderRadius: '10px', 
                    height: '8px',
                    width: '150px',
                    overflow: 'hidden',
                    marginTop: '5px'
                  }}>
                    <div style={{ 
                      background: progress.percentage === 100 ? '#28a745' : '#667eea',
                      width: `${progress.percentage}%`,
                      height: '100%',
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                </div>
              </div>

              {/* Tasks */}
              <div>
                {station.tasks.map((task) => (
                  <div 
                    key={task.id}
                    style={{ 
                      padding: '20px',
                      borderBottom: '1px solid #f1f1f1',
                      background: task.status === 'Complete' ? '#f0fff4' : 'white',
                      opacity: updating === task.id ? 0.6 : 1,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                      {/* Checkbox */}
                      <input
                        type="checkbox"
                        checked={selectedTasks.has(task.id)}
                        onChange={() => toggleTaskSelection(task.id)}
                        style={{ 
                          width: '20px', 
                          height: '20px', 
                          cursor: 'pointer',
                          accentColor: '#667eea'
                        }}
                      />

                      {/* Task Number */}
                      <div style={{ 
                        fontWeight: 'bold', 
                        fontSize: '18px',
                        color: '#666',
                        minWidth: '40px'
                      }}>
                        #{task.sequence}
                      </div>

                      {/* Task Info */}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '600', fontSize: '16px', marginBottom: '5px' }}>
                          {task.taskName}
                        </div>
                        <div style={{ fontSize: '13px', color: '#666' }}>
                          Target: {moment(task.targetDate).format('MM/DD/YY')} • {task.estimatedMinutes} mins • {task.category}
                        </div>
                      </div>

                      {/* Assignee Avatar */}
                      <div style={{
                        width: '50px',
                        height: '50px',
                        borderRadius: '50%',
                        background: getAssigneeColor(task.assignee),
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 'bold',
                        fontSize: '16px'
                      }}>
                        {getAssigneeInitials(task.assignee)}
                      </div>

                      {/* Action Buttons */}
                      <div style={{ display: 'flex', gap: '10px' }}>
                        {task.status === 'Pending' && (
                          <button
                            onClick={() => handleQuickStatusUpdate(task.id, 'In Progress')}
                            disabled={updating === task.id}
                            style={{
                              padding: '12px 24px',
                              background: '#ffc107',
                              color: '#000',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: updating === task.id ? 'not-allowed' : 'pointer',
                              fontSize: '15px',
                              fontWeight: '600',
                              minWidth: '120px'
                            }}
                          >
                            ▶ Start
                          </button>
                        )}

                        {task.status === 'In Progress' && (
                          <button
                            onClick={() => handleQuickStatusUpdate(task.id, 'Complete')}
                            disabled={updating === task.id}
                            style={{
                              padding: '12px 24px',
                              background: '#28a745',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: updating === task.id ? 'not-allowed' : 'pointer',
                              fontSize: '15px',
                              fontWeight: '600',
                              minWidth: '120px'
                            }}
                          >
                            ✓ Complete
                          </button>
                        )}

                        {task.status === 'Complete' && (
                          <div style={{
                            padding: '12px 24px',
                            background: '#28a745',
                            color: 'white',
                            borderRadius: '6px',
                            fontSize: '15px',
                            fontWeight: '600',
                            minWidth: '120px',
                            textAlign: 'center'
                          }}>
                            ✓ Done
                          </div>
                        )}

                        {task.status !== 'Pending' && (
                          <button
                            onClick={() => handleQuickStatusUpdate(task.id, 'Pending')}
                            disabled={updating === task.id}
                            style={{
                              padding: '12px 24px',
                              background: '#6c757d',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: updating === task.id ? 'not-allowed' : 'pointer',
                              fontSize: '15px',
                              fontWeight: '600'
                            }}
                          >
                            ↺ Reset
                          </button>
                        )}

                        {/* Notes Button */}
                        <button
                          onClick={() => setShowNotes({...showNotes, [task.id]: !showNotes[task.id]})}
                          style={{
                            padding: '12px 16px',
                            background: task.notes ? '#667eea' : '#e0e0e0',
                            color: task.notes ? 'white' : '#666',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '15px',
                            fontWeight: '600'
                          }}
                        >
                          📝
                        </button>
                      </div>
                    </div>

                    {/* Notes Section */}
                    {showNotes[task.id] && (
                      <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #ddd' }}>
                        <textarea
                          value={task.notes || ''}
                          onChange={(e) => {
                            const updatedTasks = tasks.map(t => 
                              t.id === task.id ? {...t, notes: e.target.value} : t
                            );
                            setTasks(updatedTasks);
                          }}
                          onBlur={(e) => handleNoteUpdate(task.id, e.target.value)}
                          placeholder="Add notes..."
                          style={{
                            width: '100%',
                            minHeight: '80px',
                            padding: '10px',
                            border: '2px solid #ddd',
                            borderRadius: '6px',
                            fontSize: '14px',
                            fontFamily: 'inherit',
                            resize: 'vertical'
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default EnhancedQuickInput;
