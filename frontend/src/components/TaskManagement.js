import React, { useState, useEffect } from 'react';
import axios from 'axios';
import moment from 'moment';

const TaskManagement = ({ refreshTrigger, onDataChange }) => {
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [taskTemplates, setTaskTemplates] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [filters, setFilters] = useState({
    podId: '',
    status: '',
    assignee: '',
    station: '',
    category: ''
  });

  const [newTask, setNewTask] = useState({
    podId: '',
    taskName: '',
    assignee: '',
    station: 'Station 1',
    targetDate: moment().format('YYYY-MM-DD'),
    daysBeforeInspection: 5,
    actualStartDate: '',
    actualEndDate: '',
    status: 'Pending',
    estimatedHours: 0,
    actualHours: 0,
    category: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, [refreshTrigger]); // Re-fetch when refreshTrigger changes

  useEffect(() => {
    applyFilters();
  }, [tasks, filters]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tasksResponse, templatesResponse, assigneesResponse] = await Promise.all([
        axios.get('/api/detailed-tasks'),
        axios.get('/api/task-templates'),
        axios.get('/api/assignees')
      ]);

      setTasks(tasksResponse.data);
      setTaskTemplates(templatesResponse.data);
      setAssignees(assigneesResponse.data);
    } catch (err) {
      setError('Failed to fetch task data');
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...tasks];

    Object.keys(filters).forEach(key => {
      if (filters[key]) {
        filtered = filtered.filter(task => {
          if (key === 'station') {
            return task[key] == filters[key];
          }
          return task[key]?.toLowerCase().includes(filters[key].toLowerCase());
        });
      }
    });

    setFilteredTasks(filtered);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      podId: '',
      status: '',
      assignee: '',
      station: '',
      category: ''
    });
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('/api/detailed-tasks', newTask);
      if (response.data.success) {
        setSuccess('Task added successfully!');
        setShowAddForm(false);
        setNewTask({
          podId: '',
          taskName: '',
          assignee: '',
          station: 'Station 1',
          targetDate: moment().format('YYYY-MM-DD'),
          daysBeforeInspection: 5,
          actualStartDate: '',
          actualEndDate: '',
          status: 'Pending',
          estimatedHours: 0,
          actualHours: 0,
          category: '',
          notes: ''
        });
        fetchData();
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      setError('Failed to add task');
      console.error('Error adding task:', err);
    }
  };

  const handleUpdateTask = async (taskId, updates) => {
    try {
      const response = await axios.put(`/api/detailed-tasks/${taskId}`, updates);
      if (response.data.success) {
        setSuccess('Task updated successfully!');
        setEditingTask(null);
        fetchData();
        
        // Notify parent component that data changed
        if (onDataChange) {
          onDataChange();
        }
        
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      setError('Failed to update task');
      console.error('Error updating task:', err);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        const response = await axios.delete(`/api/detailed-tasks/${taskId}`);
        if (response.data.success) {
          setSuccess('Task deleted successfully!');
          fetchData();
          
          // Notify parent component that data changed
          if (onDataChange) {
            onDataChange();
          }
          
          setTimeout(() => setSuccess(null), 3000);
        }
      } catch (err) {
        setError('Failed to delete task');
        console.error('Error deleting task:', err);
      }
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Complete': return '#28a745';
      case 'In Progress': return '#ffc107';
      case 'Pending': return '#6c757d';
      case 'On Hold': return '#dc3545';
      default: return '#6c757d';
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Plumbing': '#007bff',
      'Electrical': '#ffc107',
      'Structure': '#28a745',
      'Insulation': '#6f42c1',
      'Drywall': '#fd7e14',
      'Finishing': '#20c997',
      'QC': '#dc3545'
    };
    return colors[category] || '#6c757d';
  };

  if (loading) {
    return <div className="loading">Loading task management...</div>;
  }

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '20px' 
      }}>
        <h2>📋 Task Management</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowAddForm(true)}
        >
          + Add New Task
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      {/* Filters */}
      <div style={{ 
        background: 'white', 
        padding: '20px', 
        borderRadius: '10px', 
        marginBottom: '20px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <h3>🔍 Filters</h3>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
          gap: '15px',
          marginBottom: '15px'
        }}>
          <div>
            <label>Pod ID:</label>
            <input
              type="text"
              value={filters.podId}
              onChange={(e) => handleFilterChange('podId', e.target.value)}
              placeholder="e.g., Pod_001"
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            />
          </div>
          <div>
            <label>Status:</label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Complete">Complete</option>
              <option value="On Hold">On Hold</option>
            </select>
          </div>
          <div>
            <label>Assignee:</label>
            <select
              value={filters.assignee}
              onChange={(e) => handleFilterChange('assignee', e.target.value)}
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            >
              <option value="">All Assignees</option>
              {assignees.map(assignee => (
                <option key={assignee} value={assignee}>{assignee}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Station:</label>
            <select
              value={filters.station}
              onChange={(e) => handleFilterChange('station', e.target.value)}
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            >
              <option value="">All Stations</option>
              <option value="Pod-Line 1">Pod-Line 1</option>
              <option value="Pod-Line 2">Pod-Line 2</option>
              <option value="Pod-Line 3">Pod-Line 3</option>
              <option value="QC/Misc">QC/Misc</option>
            </select>
          </div>
          <div>
            <label>Category:</label>
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            >
              <option value="">All Categories</option>
              <option value="Plumbing">Plumbing</option>
              <option value="Electrical">Electrical</option>
              <option value="Structure">Structure</option>
              <option value="Insulation">Insulation</option>
              <option value="Drywall">Drywall</option>
              <option value="Finishing">Finishing</option>
              <option value="QC">QC</option>
            </select>
          </div>
        </div>
        <button 
          className="btn btn-secondary"
          onClick={clearFilters}
        >
          Clear All Filters
        </button>
        <span style={{ marginLeft: '15px', color: '#666' }}>
          Showing {filteredTasks.length} of {tasks.length} tasks
        </span>
      </div>

      {/* Task List */}
      <div style={{ 
        background: 'white', 
        borderRadius: '10px', 
        overflow: 'hidden',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <div style={{ 
          padding: '15px', 
          background: '#f8f9fa', 
          borderBottom: '1px solid #dee2e6',
          fontWeight: '600'
        }}>
          Task List ({filteredTasks.length} tasks)
        </div>
        
        <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
          {filteredTasks.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
              No tasks found matching the current filters.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead style={{ background: '#f8f9fa', position: 'sticky', top: 0 }}>
                <tr>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Task Description</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Pod</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Assignee</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Station</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Target Date</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Days Before</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Est. Mins</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map(task => (
                  <tr key={task.id} style={{ borderBottom: '1px solid #f1f1f1' }}>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: '600' }}>{task.taskName}</div>
                      {task.notes && (
                        <div style={{ fontSize: '12px', color: '#666', marginTop: '2px' }}>
                          {task.notes}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '12px' }}>{task.podId}</td>
                    <td style={{ padding: '12px' }}>{task.assignee}</td>
                    <td style={{ padding: '12px' }}>{task.station}</td>
                    <td style={{ padding: '12px' }}>
                      {moment(task.targetDate).format('MM/DD/YY')}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      <span style={{
                        padding: '2px 6px',
                        borderRadius: '8px',
                        fontSize: '12px',
                        backgroundColor: '#e3f2fd',
                        color: '#1976d2',
                        fontWeight: '600'
                      }}>
                        {task.daysBeforeInspection || 'N/A'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      <span style={{ fontWeight: '600', color: '#495057' }}>
                        {task.estimatedMinutes || (task.estimatedHours ? Math.round(task.estimatedHours * 60) : 'N/A')}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        backgroundColor: getStatusColor(task.status) + '20',
                        color: getStatusColor(task.status),
                        fontWeight: '600'
                      }}>
                        {task.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button
                          onClick={() => setEditingTask(task)}
                          style={{
                            padding: '4px 8px',
                            border: 'none',
                            borderRadius: '3px',
                            background: '#007bff',
                            color: 'white',
                            cursor: 'pointer',
                            fontSize: '12px'
                          }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteTask(task.id)}
                          style={{
                            padding: '4px 8px',
                            border: 'none',
                            borderRadius: '3px',
                            background: '#dc3545',
                            color: 'white',
                            cursor: 'pointer',
                            fontSize: '12px'
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add Task Modal */}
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
            width: '500px',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <h3>Add New Task</h3>
            <form onSubmit={handleAddTask}>
              <div style={{ marginBottom: '15px' }}>
                <label>Pod ID:</label>
                <input
                  type="text"
                  value={newTask.podId}
                  onChange={(e) => setNewTask({...newTask, podId: e.target.value})}
                  required
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Task Name:</label>
                <input
                  type="text"
                  value={newTask.taskName}
                  onChange={(e) => setNewTask({...newTask, taskName: e.target.value})}
                  required
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Assignee:</label>
                <select
                  value={newTask.assignee}
                  onChange={(e) => setNewTask({...newTask, assignee: e.target.value})}
                  required
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                >
                  <option value="">Select Assignee</option>
                  {assignees.map(assignee => (
                    <option key={assignee} value={assignee}>{assignee}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <div>
                  <label>Station:</label>
                  <select
                    value={newTask.station}
                    onChange={(e) => setNewTask({...newTask, station: e.target.value})}
                    style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                  >
                    <option value="Pod-Line 1">Pod-Line 1</option>
                    <option value="Pod-Line 2">Pod-Line 2</option>
                    <option value="Pod-Line 3">Pod-Line 3</option>
                    <option value="QC/Misc">QC/Misc</option>
                  </select>
                </div>
                <div>
                  <label>Category:</label>
                  <select
                    value={newTask.category}
                    onChange={(e) => setNewTask({...newTask, category: e.target.value})}
                    style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                  >
                    <option value="">Select Category</option>
                    <option value="Plumbing">Plumbing</option>
                    <option value="Electrical">Electrical</option>
                    <option value="Structure">Structure</option>
                    <option value="Insulation">Insulation</option>
                    <option value="Drywall">Drywall</option>
                    <option value="Finishing">Finishing</option>
                    <option value="QC">QC</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <div>
                  <label>Target Date:</label>
                  <input
                    type="date"
                    value={newTask.targetDate}
                    onChange={(e) => setNewTask({...newTask, targetDate: e.target.value})}
                    style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                  />
                </div>
                <div>
                  <label>Days Before Inspection:</label>
                  <input
                    type="number"
                    value={newTask.daysBeforeInspection}
                    onChange={(e) => setNewTask({...newTask, daysBeforeInspection: parseInt(e.target.value)})}
                    min="1"
                    max="30"
                    style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <div>
                  <label>Estimated Hours:</label>
                  <input
                    type="number"
                    value={newTask.estimatedHours}
                    onChange={(e) => setNewTask({...newTask, estimatedHours: parseFloat(e.target.value)})}
                    min="0"
                    step="0.5"
                    style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                  />
                </div>
                <div>
                  <label>Actual Hours:</label>
                  <input
                    type="number"
                    value={newTask.actualHours}
                    onChange={(e) => setNewTask({...newTask, actualHours: parseFloat(e.target.value)})}
                    min="0"
                    step="0.5"
                    style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                  />
                </div>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Notes:</label>
                <textarea
                  value={newTask.notes}
                  onChange={(e) => setNewTask({...newTask, notes: e.target.value})}
                  rows="3"
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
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
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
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
            width: '500px',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <h3>Edit Task</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              handleUpdateTask(editingTask.id, editingTask);
            }}>
              <div style={{ marginBottom: '15px' }}>
                <label>Task Name:</label>
                <input
                  type="text"
                  value={editingTask.taskName}
                  onChange={(e) => setEditingTask({...editingTask, taskName: e.target.value})}
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Status:</label>
                <select
                  value={editingTask.status}
                  onChange={(e) => setEditingTask({...editingTask, status: e.target.value})}
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Complete">Complete</option>
                  <option value="On Hold">On Hold</option>
                </select>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Assignee:</label>
                <select
                  value={editingTask.assignee}
                  onChange={(e) => setEditingTask({...editingTask, assignee: e.target.value})}
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                >
                  {assignees.map(assignee => (
                    <option key={assignee} value={assignee}>{assignee}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <div>
                  <label>Actual Start Date:</label>
                  <input
                    type="date"
                    value={editingTask.actualStartDate || ''}
                    onChange={(e) => setEditingTask({...editingTask, actualStartDate: e.target.value})}
                    style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                  />
                </div>
                <div>
                  <label>Actual End Date:</label>
                  <input
                    type="date"
                    value={editingTask.actualEndDate || ''}
                    onChange={(e) => setEditingTask({...editingTask, actualEndDate: e.target.value})}
                    style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                  />
                </div>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Actual Hours:</label>
                <input
                  type="number"
                  value={editingTask.actualHours || 0}
                  onChange={(e) => setEditingTask({...editingTask, actualHours: parseFloat(e.target.value)})}
                  min="0"
                  step="0.5"
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Notes:</label>
                <textarea
                  value={editingTask.notes || ''}
                  onChange={(e) => setEditingTask({...editingTask, notes: e.target.value})}
                  rows="3"
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskManagement;
