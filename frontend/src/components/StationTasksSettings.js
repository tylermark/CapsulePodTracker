import React, { useState, useEffect } from 'react';
import apiClient, { handleApiCall } from '../utils/apiClient';

const StationTasksSettings = () => {
  const [stationTasks, setStationTasks] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingStation, setEditingStation] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const result = await handleApiCall(() => apiClient.get('/api/settings'), 'Loading settings');
      if (result.success && result.data.stationTasks) {
        setStationTasks(result.data.stationTasks);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching settings:', error);
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await handleApiCall(
        () => apiClient.put('/api/settings', { stationTasks }),
        'Saving station tasks'
      );
      
      if (result.success) {
        alert('Station tasks saved successfully!');
      } else {
        alert('Failed to save station tasks');
      }
    } catch (error) {
      console.error('Error saving:', error);
      alert('Failed to save station tasks');
    } finally {
      setSaving(false);
    }
  };

  const addTask = (station, day) => {
    const newTask = {
      name: 'New Task',
      category: 'General',
      estimatedHours: 1
    };
    
    setStationTasks(prev => ({
      ...prev,
      [station]: {
        ...prev[station],
        [day]: [...prev[station][day], newTask]
      }
    }));
  };

  const updateTask = (station, day, index, field, value) => {
    setStationTasks(prev => {
      const newTasks = { ...prev };
      newTasks[station][day][index][field] = field === 'estimatedHours' ? parseFloat(value) || 0 : value;
      return newTasks;
    });
  };

  const deleteTask = (station, day, index) => {
    if (!window.confirm('Delete this task?')) return;
    
    setStationTasks(prev => ({
      ...prev,
      [station]: {
        ...prev[station],
        [day]: prev[station][day].filter((_, i) => i !== index)
      }
    }));
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>⚙️</div>
        <div style={{ fontSize: '18px', color: '#666' }}>Loading settings...</div>
      </div>
    );
  }

  if (!stationTasks) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>⚠️</div>
        <div style={{ fontSize: '18px', color: '#666' }}>Failed to load station tasks</div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '32px', color: '#333' }}>🏗️ Station Tasks Configuration</h1>
          <p style={{ color: '#666', margin: '8px 0 0 0' }}>
            Configure tasks for each station (Day 1 and Day 2)
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            padding: '12px 24px',
            background: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: saving ? 'not-allowed' : 'pointer',
            fontSize: '16px',
            fontWeight: '600',
            opacity: saving ? 0.6 : 1
          }}
        >
          {saving ? 'Saving...' : '💾 Save Changes'}
        </button>
      </div>

      {/* Info Box */}
      <div style={{
        background: '#e7f3ff',
        border: '2px solid #667eea',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '30px'
      }}>
        <div style={{ fontWeight: '600', marginBottom: '8px', color: '#333' }}>
          📋 How It Works:
        </div>
        <ul style={{ margin: 0, paddingLeft: '20px', color: '#666' }}>
          <li>Pods move through 5 stations sequentially</li>
          <li>Each station has Day 1 and Day 2 tasks (2 days per station)</li>
          <li>Line A starts on Day 1, Line B starts on Day 2 (alternating pattern)</li>
          <li>All tasks in a station must be complete before moving to next station</li>
        </ul>
      </div>

      {/* Stations Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))', gap: '20px' }}>
        {Object.entries(stationTasks).map(([stationName, stationData]) => (
          <div key={stationName} style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', color: '#333' }}>
              {stationName}
            </h3>

            {/* Day 1 Tasks */}
            <div style={{ marginBottom: '24px' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px'
              }}>
                <h4 style={{ margin: 0, fontSize: '16px', color: '#667eea' }}>📅 Day 1</h4>
                <button
                  onClick={() => addTask(stationName, 'day1')}
                  style={{
                    padding: '6px 12px',
                    background: '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}
                >
                  + Add Task
                </button>
              </div>
              {/* Column Headers */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '2fr 1fr 80px 40px',
                gap: '8px',
                padding: '8px 12px',
                fontWeight: '600',
                fontSize: '12px',
                color: '#666',
                borderBottom: '2px solid #e9ecef',
                marginBottom: '8px'
              }}>
                <div>Task Name</div>
                <div>Category</div>
                <div>Hours</div>
                <div></div>
              </div>
              
              {stationData.day1.map((task, index) => (
                <div key={index} style={{
                  padding: '12px',
                  background: '#f8f9fa',
                  borderRadius: '8px',
                  marginBottom: '8px'
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 80px 40px', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={task.name}
                      onChange={(e) => updateTask(stationName, 'day1', index, 'name', e.target.value)}
                      placeholder="Task name"
                      style={{
                        padding: '8px',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        fontSize: '14px'
                      }}
                    />
                    <input
                      type="text"
                      value={task.category}
                      onChange={(e) => updateTask(stationName, 'day1', index, 'category', e.target.value)}
                      placeholder="Category"
                      style={{
                        padding: '8px',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        fontSize: '14px'
                      }}
                    />
                    <input
                      type="number"
                      value={task.estimatedHours}
                      onChange={(e) => updateTask(stationName, 'day1', index, 'estimatedHours', e.target.value)}
                      placeholder="Hours"
                      step="0.5"
                      min="0"
                      style={{
                        padding: '8px',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        fontSize: '14px'
                      }}
                    />
                    <button
                      onClick={() => deleteTask(stationName, 'day1', index)}
                      style={{
                        padding: '8px',
                        background: '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Day 2 Tasks */}
            <div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px'
              }}>
                <h4 style={{ margin: 0, fontSize: '16px', color: '#667eea' }}>📅 Day 2</h4>
                <button
                  onClick={() => addTask(stationName, 'day2')}
                  style={{
                    padding: '6px 12px',
                    background: '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}
                >
                  + Add Task
                </button>
              </div>
              {/* Column Headers */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '2fr 1fr 80px 40px',
                gap: '8px',
                padding: '8px 12px',
                fontWeight: '600',
                fontSize: '12px',
                color: '#666',
                borderBottom: '2px solid #e9ecef',
                marginBottom: '8px'
              }}>
                <div>Task Name</div>
                <div>Category</div>
                <div>Hours</div>
                <div></div>
              </div>
              
              {stationData.day2.map((task, index) => (
                <div key={index} style={{
                  padding: '12px',
                  background: '#f8f9fa',
                  borderRadius: '8px',
                  marginBottom: '8px'
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 80px 40px', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={task.name}
                      onChange={(e) => updateTask(stationName, 'day2', index, 'name', e.target.value)}
                      placeholder="Task name"
                      style={{
                        padding: '8px',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        fontSize: '14px'
                      }}
                    />
                    <input
                      type="text"
                      value={task.category}
                      onChange={(e) => updateTask(stationName, 'day2', index, 'category', e.target.value)}
                      placeholder="Category"
                      style={{
                        padding: '8px',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        fontSize: '14px'
                      }}
                    />
                    <input
                      type="number"
                      value={task.estimatedHours}
                      onChange={(e) => updateTask(stationName, 'day2', index, 'estimatedHours', e.target.value)}
                      placeholder="Hours"
                      step="0.5"
                      min="0"
                      style={{
                        padding: '8px',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        fontSize: '14px'
                      }}
                    />
                    <button
                      onClick={() => deleteTask(stationName, 'day2', index)}
                      style={{
                        padding: '8px',
                        background: '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Save Button at Bottom */}
      <div style={{ marginTop: '30px', textAlign: 'center' }}>
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            padding: '16px 48px',
            background: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: saving ? 'not-allowed' : 'pointer',
            fontSize: '18px',
            fontWeight: '600',
            opacity: saving ? 0.6 : 1,
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}
        >
          {saving ? 'Saving...' : '💾 Save All Changes'}
        </button>
      </div>
    </div>
  );
};

export default StationTasksSettings;
