import React, { useState, useEffect } from 'react';
import axios from 'axios';
import moment from 'moment';

const PodManagement = () => {
  const [pods, setPods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingPod, setEditingPod] = useState(null);
  const [tasksNearDeadline, setTasksNearDeadline] = useState([]);

  const [newPod, setNewPod] = useState({
    id: '',
    inspectionDate: '',
    daysBeforeInspection: 5,
    line: 'A'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [podsResponse, deadlineTasksResponse] = await Promise.all([
        axios.get('/api/pods'),
        axios.get('/api/tasks/deadline/7')
      ]);

      setPods(podsResponse.data);
      setTasksNearDeadline(deadlineTasksResponse.data);
    } catch (err) {
      setError('Failed to fetch pod data');
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPod = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('/api/pods/inspection', newPod);
      if (response.data.success) {
        setSuccess('Pod added successfully!');
        setShowAddForm(false);
        setNewPod({
          id: '',
          inspectionDate: '',
          daysBeforeInspection: 5,
          line: 'A'
        });
        fetchData();
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      setError('Failed to add pod');
      console.error('Error adding pod:', err);
    }
  };

  const handleUpdatePod = async (podId, updates) => {
    try {
      const response = await axios.put(`/api/pods/${podId}/inspection`, updates);
      if (response.data.success) {
        setSuccess('Pod updated successfully!');
        setEditingPod(null);
        fetchData();
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      setError('Failed to update pod');
      console.error('Error updating pod:', err);
    }
  };

  const handleGenerateAllTasks = async (podId, inspectionDate) => {
    if (!window.confirm(`Generate all 14 tasks for ${podId}? This will create the complete task sequence.`)) {
      return;
    }

    try {
      const response = await axios.post('/api/detailed-tasks/generate-for-pod', {
        podId,
        inspectionDate,
        defaultAssignee: 'Unassigned'
      });
      
      if (response.data.success) {
        setSuccess(`Successfully generated ${response.data.count} tasks for ${podId}!`);
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      setError('Failed to generate tasks');
      console.error('Error generating tasks:', err);
    }
  };

  const calculateDaysUntilInspection = (inspectionDate) => {
    const days = moment(inspectionDate).diff(moment(), 'days');
    return days;
  };

  const getInspectionStatusColor = (daysUntil) => {
    if (daysUntil < 0) return '#dc3545'; // Overdue - red
    if (daysUntil <= 7) return '#ffc107'; // Warning - yellow
    if (daysUntil <= 14) return '#fd7e14'; // Caution - orange
    return '#28a745'; // Good - green
  };

  const getInspectionStatusText = (daysUntil) => {
    if (daysUntil < 0) return `${Math.abs(daysUntil)} days overdue`;
    if (daysUntil === 0) return 'Today';
    if (daysUntil === 1) return 'Tomorrow';
    return `${daysUntil} days`;
  };

  if (loading) {
    return <div className="loading">Loading pod management...</div>;
  }

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '20px'
      }}>
        <div>
          <h2>🏗️ Pod Task Dashboard</h2>
          <p style={{ color: '#666', margin: '5px 0 0 0' }}>
            Quick task updates for each pod
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          style={{
            padding: '12px 24px',
            background: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '14px'
          }}
        >
          + Add New Pod
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      {/* Pod Overview Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
        gap: '20px',
        marginBottom: '30px'
      }}>
        {pods.map(pod => {
          const daysUntilInspection = calculateDaysUntilInspection(pod.inspectionDate);
          const statusColor = getInspectionStatusColor(daysUntilInspection);
          
          return (
            <div key={pod.id} style={{
              background: 'white',
              borderRadius: '10px',
              padding: '20px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              border: `3px solid ${statusColor}20`
            }}>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                marginBottom: '15px'
              }}>
                <h3 style={{ margin: 0, color: '#333' }}>{pod.id}</h3>
                <span style={{
                  padding: '4px 8px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  backgroundColor: statusColor + '20',
                  color: statusColor,
                  fontWeight: '600'
                }}>
                  Line {pod.line}
                </span>
              </div>

              <div style={{ marginBottom: '10px' }}>
                <strong>Inspection Date:</strong>
                <div style={{ fontSize: '18px', fontWeight: '600', color: statusColor }}>
                  {moment(pod.inspectionDate).format('MMM DD, YYYY')}
                </div>
              </div>

              <div style={{ marginBottom: '10px' }}>
                <strong>Completion Target:</strong>
                <div>{moment(pod.completionDate).format('MMM DD, YYYY')}</div>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <strong>Days Until Inspection:</strong>
                <div style={{ 
                  fontSize: '16px', 
                  fontWeight: '600', 
                  color: statusColor 
                }}>
                  {getInspectionStatusText(daysUntilInspection)}
                </div>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <strong>Buffer Days:</strong> {pod.daysBeforeInspection} days before inspection
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setEditingPod(pod)}
                  style={{
                    padding: '8px 16px',
                    border: 'none',
                    borderRadius: '5px',
                    background: '#007bff',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '14px',
                    flex: 1
                  }}
                >
                  Edit Date
                </button>
                <button
                  onClick={() => handleGenerateAllTasks(pod.id, pod.inspectionDate)}
                  style={{
                    padding: '8px 16px',
                    border: 'none',
                    borderRadius: '5px',
                    background: '#28a745',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '14px',
                    flex: 1
                  }}
                >
                  Generate Tasks
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tasks Near Deadline */}
      {tasksNearDeadline.length > 0 && (
        <div style={{
          background: 'white',
          borderRadius: '10px',
          padding: '20px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          marginBottom: '20px'
        }}>
          <h3 style={{ color: '#dc3545', marginBottom: '15px' }}>
            ⚠️ Tasks Near Deadline (Next 7 Days)
          </h3>
          <div style={{ display: 'grid', gap: '10px' }}>
            {tasksNearDeadline.map(task => (
              <div key={task.id} style={{
                padding: '12px',
                background: '#fff3cd',
                borderLeft: '4px solid #ffc107',
                borderRadius: '5px'
              }}>
                <div style={{ fontWeight: '600' }}>{task.taskName}</div>
                <div style={{ fontSize: '14px', color: '#666' }}>
                  {task.podId} • {task.assignee} • Target: {moment(task.targetDate).format('MM/DD/YY')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inspection Schedule Timeline */}
      <div style={{
        background: 'white',
        borderRadius: '10px',
        padding: '20px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <h3>📅 Inspection Timeline</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8f9fa' }}>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Pod</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Line</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Completion Target</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Inspection Date</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Days Until</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {pods.map(pod => {
                const daysUntil = calculateDaysUntilInspection(pod.inspectionDate);
                const statusColor = getInspectionStatusColor(daysUntil);
                
                return (
                  <tr key={pod.id} style={{ borderBottom: '1px solid #f1f1f1' }}>
                    <td style={{ padding: '12px', fontWeight: '600' }}>{pod.id}</td>
                    <td style={{ padding: '12px' }}>Line {pod.line}</td>
                    <td style={{ padding: '12px' }}>{moment(pod.completionDate).format('MM/DD/YY')}</td>
                    <td style={{ padding: '12px' }}>{moment(pod.inspectionDate).format('MM/DD/YY')}</td>
                    <td style={{ padding: '12px', color: statusColor, fontWeight: '600' }}>
                      {getInspectionStatusText(daysUntil)}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        backgroundColor: statusColor + '20',
                        color: statusColor,
                        fontWeight: '600'
                      }}>
                        {daysUntil < 0 ? 'Overdue' : daysUntil <= 7 ? 'Urgent' : 'On Track'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Pod Modal */}
      {showAddForm && (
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
            background: 'white',
            padding: '30px',
            borderRadius: '10px',
            width: '400px'
          }}>
            <h3>Add New Pod</h3>
            <form onSubmit={handleAddPod}>
              <div style={{ marginBottom: '15px' }}>
                <label>Pod ID:</label>
                <input
                  type="text"
                  value={newPod.id}
                  onChange={(e) => setNewPod({...newPod, id: e.target.value})}
                  required
                  placeholder="e.g., Pod 6"
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Inspection Date:</label>
                <input
                  type="date"
                  value={newPod.inspectionDate}
                  onChange={(e) => setNewPod({...newPod, inspectionDate: e.target.value})}
                  required
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Days Before Inspection (Buffer):</label>
                <input
                  type="number"
                  value={newPod.daysBeforeInspection}
                  onChange={(e) => setNewPod({...newPod, daysBeforeInspection: parseInt(e.target.value)})}
                  min="1"
                  max="14"
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Production Line:</label>
                <select
                  value={newPod.line}
                  onChange={(e) => setNewPod({...newPod, line: e.target.value})}
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                >
                  <option value="A">Line A</option>
                  <option value="B">Line B</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Pod
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Pod Modal */}
      {editingPod && (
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
            background: 'white',
            padding: '30px',
            borderRadius: '10px',
            width: '400px'
          }}>
            <h3>Edit {editingPod.id} Inspection</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              handleUpdatePod(editingPod.id, {
                inspectionDate: editingPod.inspectionDate,
                daysBeforeInspection: editingPod.daysBeforeInspection
              });
            }}>
              <div style={{ marginBottom: '15px' }}>
                <label>Inspection Date:</label>
                <input
                  type="date"
                  value={editingPod.inspectionDate}
                  onChange={(e) => setEditingPod({...editingPod, inspectionDate: e.target.value})}
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Days Before Inspection (Buffer):</label>
                <input
                  type="number"
                  value={editingPod.daysBeforeInspection}
                  onChange={(e) => setEditingPod({...editingPod, daysBeforeInspection: parseInt(e.target.value)})}
                  min="1"
                  max="14"
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              <div style={{ 
                padding: '10px', 
                background: '#e3f2fd', 
                borderRadius: '5px', 
                marginBottom: '15px',
                fontSize: '14px'
              }}>
                <strong>New Completion Target:</strong> {
                  moment(editingPod.inspectionDate).subtract(editingPod.daysBeforeInspection, 'days').format('MMM DD, YYYY')
                }
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setEditingPod(null)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Pod
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PodManagement;
