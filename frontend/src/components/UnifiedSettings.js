import React, { useState, useEffect } from 'react';
import { Settings } from 'lucide-react';
import apiClient, { handleApiCall } from '../utils/apiClient';
import { useTheme } from '../contexts/ThemeContext';
import { TabLayout } from './TabLayout';

const UnifiedSettings = () => {
  const { colors, variant, setThemeVariant, availableVariants, toggleTheme, theme } = useTheme();
  const [activeSection, setActiveSection] = useState('station');
  const [stationTasks, setStationTasks] = useState(null);
  const [offlineTaskTemplates, setOfflineTaskTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const [settingsResult, templatesResult] = await Promise.all([
        handleApiCall(() => apiClient.get('/api/settings'), 'Loading settings'),
        handleApiCall(() => apiClient.get('/api/offline-tasks/templates'), 'Loading offline task templates')
      ]);
      
      if (settingsResult.success && settingsResult.data.stationTasks) {
        setStationTasks(settingsResult.data.stationTasks);
      }
      
      if (templatesResult.success && templatesResult.data.templates) {
        setOfflineTaskTemplates(templatesResult.data.templates);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching settings:', error);
      setLoading(false);
    }
  };

  const handleSaveStationTasks = async () => {
    setSaving(true);
    try {
      const result = await handleApiCall(
        () => apiClient.put('/api/settings', { stationTasks }),
        'Saving station tasks'
      );
      
      if (result.success) {
        alert('✅ Station tasks saved successfully!');
      } else {
        alert('❌ Failed to save station tasks');
      }
    } catch (error) {
      console.error('Error saving:', error);
      alert('❌ Failed to save station tasks');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOfflineTasks = async () => {
    setSaving(true);
    try {
      console.log('Saving offline tasks:', offlineTaskTemplates);
      
      const result = await handleApiCall(
        () => apiClient.put('/api/offline-tasks/templates', { templates: offlineTaskTemplates }),
        'Saving offline tasks'
      );
      
      console.log('Save result:', result);
      
      if (result.success) {
        alert('✅ Offline task templates saved successfully!');
        // Refresh to get updated templates
        await fetchSettings();
      } else {
        const errorMsg = result.error || 'Unknown error';
        alert(`❌ Failed to save offline tasks: ${errorMsg}`);
        console.error('Save failed:', result);
      }
    } catch (error) {
      console.error('Error saving:', error);
      alert(`❌ Failed to save offline tasks: ${error.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  // Station Tasks Functions
  const addStationTask = (station, day) => {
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

  const updateStationTask = (station, day, index, field, value) => {
    setStationTasks(prev => {
      const newTasks = { ...prev };
      newTasks[station][day][index][field] = field === 'estimatedHours' ? parseFloat(value) || 0 : value;
      return newTasks;
    });
  };

  const deleteStationTask = (station, day, index) => {
    if (!window.confirm('Delete this task?')) return;
    
    setStationTasks(prev => ({
      ...prev,
      [station]: {
        ...prev[station],
        [day]: prev[station][day].filter((_, i) => i !== index)
      }
    }));
  };

  // Offline Tasks Functions
  const addOfflineTask = () => {
    const newTask = {
      id: `OFF${String(offlineTaskTemplates.length + 1).padStart(3, '0')}`,
      name: 'New Offline Task',
      category: 'General',
      estimatedHours: 1,
      estimatedMinutes: 60,
      order: offlineTaskTemplates.length + 1
    };
    
    setOfflineTaskTemplates(prev => [...prev, newTask]);
  };

  const updateOfflineTask = (index, field, value) => {
    setOfflineTaskTemplates(prev => {
      const newTasks = [...prev];
      if (field === 'estimatedHours') {
        newTasks[index][field] = parseFloat(value) || 0;
        newTasks[index]['estimatedMinutes'] = (parseFloat(value) || 0) * 60;
      } else {
        newTasks[index][field] = value;
      }
      return newTasks;
    });
  };

  const deleteOfflineTask = (index) => {
    if (!window.confirm('Delete this offline task?')) return;
    
    setOfflineTaskTemplates(prev => prev.filter((_, i) => i !== index));
  };

  const moveOfflineTask = (index, direction) => {
    const newTasks = [...offlineTaskTemplates];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    
    if (newIndex < 0 || newIndex >= newTasks.length) return;
    
    [newTasks[index], newTasks[newIndex]] = [newTasks[newIndex], newTasks[index]];
    
    // Update order numbers
    newTasks.forEach((task, i) => {
      task.order = i + 1;
    });
    
    setOfflineTaskTemplates(newTasks);
  };

  if (loading) {
    return (
      <TabLayout
        icon={<Settings size={28} />}
        title="Settings"
        description="Configure station tasks and offline/pre-production tasks"
      >
        <div style={{ fontSize: '48px', marginBottom: '20px', textAlign: 'center' }}>⚙️</div>
        <div style={{ fontSize: '18px', color: colors.textSecondary, textAlign: 'center' }}>Loading settings...</div>
      </TabLayout>
    );
  }

  return (
    <TabLayout
      icon={<Settings size={28} />}
      title="Settings & Configuration"
      description="Configure station tasks and offline/pre-production tasks"
    >

      {/* Tab Navigation */}
      <div style={{
        display: 'flex',
        gap: '10px',
        marginBottom: '30px',
        borderBottom: `2px solid ${colors.border}`
      }}>
        <button
          onClick={() => setActiveSection('station')}
          style={{
            padding: '12px 24px',
            background: activeSection === 'station' ? colors.primary : colors.cardBg,
            color: activeSection === 'station' ? 'white' : colors.textPrimary,
            border: `2px solid ${activeSection === 'station' ? colors.primary : colors.border}`,
            borderBottom: activeSection === 'station' ? `3px solid ${colors.primary}` : '3px solid transparent',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: '600',
            transition: 'all 0.3s'
          }}
        >
          🏗️ Station Tasks
        </button>
        <button
          onClick={() => setActiveSection('offline')}
          style={{
            padding: '12px 24px',
            background: activeSection === 'offline' ? colors.primary : colors.cardBg,
            color: activeSection === 'offline' ? 'white' : colors.textPrimary,
            border: `2px solid ${activeSection === 'offline' ? colors.primary : colors.border}`,
            borderBottom: activeSection === 'offline' ? `3px solid ${colors.primary}` : '3px solid transparent',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: '600',
            transition: 'all 0.3s'
          }}
        >
          🔧 Offline Tasks
        </button>
        <button
          onClick={() => setActiveSection('theme')}
          style={{
            padding: '12px 24px',
            background: activeSection === 'theme' ? colors.primary : colors.cardBg,
            color: activeSection === 'theme' ? 'white' : colors.textPrimary,
            border: `2px solid ${activeSection === 'theme' ? colors.primary : colors.border}`,
            borderBottom: activeSection === 'theme' ? `3px solid ${colors.primary}` : '3px solid transparent',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: '600',
            transition: 'all 0.3s'
          }}
        >
          🎨 Theme Settings
        </button>
      </div>

      {/* Station Tasks Section */}
      {activeSection === 'station' && stationTasks && (
        <div>
          {/* Info Box */}
          <div style={{
            background: '#e7f3ff',
            border: '2px solid #667eea',
            borderRadius: '8px',
            padding: '16px',
            marginBottom: '30px'
          }}>
            <div style={{ fontWeight: '600', marginBottom: '8px', color: colors.textPrimary }}>
              📋 Station Tasks - How It Works:
            </div>
            <ul style={{ margin: 0, paddingLeft: '20px', color: colors.textSecondary }}>
              <li>Pods move through 5 stations sequentially</li>
              <li>Each station has Day 1 and Day 2 tasks (2 days per station)</li>
              <li>All tasks in a station must be complete before moving to next station</li>
              <li>These tasks are automatically generated when a pod is created</li>
            </ul>
          </div>

          {/* Save Button */}
          <div style={{ marginBottom: '20px', textAlign: 'right' }}>
            <button
              onClick={handleSaveStationTasks}
              disabled={saving}
              style={{
                padding: '12px 24px',
                background: colors.primary,
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: saving ? 'not-allowed' : 'pointer',
                fontSize: '16px',
                fontWeight: '600',
                opacity: saving ? 0.6 : 1
              }}
            >
              {saving ? 'Saving...' : '💾 Save Station Tasks'}
            </button>
          </div>

          {/* Stations Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))', gap: '20px' }}>
            {Object.entries(stationTasks).map(([stationName, stationData]) => (
              <div key={stationName} style={{
                background: colors.cardBg,
                borderRadius: '12px',
                padding: '24px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', color: colors.textPrimary }}>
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
                      onClick={() => addStationTask(stationName, 'day1')}
                      style={{
                        padding: '6px 12px',
                        background: '#28a745',
                        color: colors.cardBg,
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
                  
                  {stationData.day1.map((task, index) => (
                    <div key={index} style={{
                      padding: '12px',
                      background: colors.borderLight,
                      borderRadius: '8px',
                      marginBottom: '8px'
                    }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 80px 40px', gap: '8px', alignItems: 'center' }}>
                        <input
                          type="text"
                          value={task.name}
                          onChange={(e) => updateStationTask(stationName, 'day1', index, 'name', e.target.value)}
                          placeholder="Task name"
                          style={{
                            padding: '8px',
                            border: `2px solid ${colors.border}`,
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}
                        />
                        <input
                          type="text"
                          value={task.category}
                          onChange={(e) => updateStationTask(stationName, 'day1', index, 'category', e.target.value)}
                          placeholder="Category"
                          style={{
                            padding: '8px',
                            border: `2px solid ${colors.border}`,
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}
                        />
                        <input
                          type="number"
                          value={task.estimatedHours}
                          onChange={(e) => updateStationTask(stationName, 'day1', index, 'estimatedHours', e.target.value)}
                          placeholder="Hours"
                          step="0.5"
                          min="0"
                          style={{
                            padding: '8px',
                            border: `2px solid ${colors.border}`,
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}
                        />
                        <button
                          onClick={() => deleteStationTask(stationName, 'day1', index)}
                          style={{
                            padding: '8px',
                            background: '#dc3545',
                            color: colors.cardBg,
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
                      onClick={() => addStationTask(stationName, 'day2')}
                      style={{
                        padding: '6px 12px',
                        background: '#28a745',
                        color: colors.cardBg,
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
                  
                  {stationData.day2.map((task, index) => (
                    <div key={index} style={{
                      padding: '12px',
                      background: colors.borderLight,
                      borderRadius: '8px',
                      marginBottom: '8px'
                    }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 80px 40px', gap: '8px', alignItems: 'center' }}>
                        <input
                          type="text"
                          value={task.name}
                          onChange={(e) => updateStationTask(stationName, 'day2', index, 'name', e.target.value)}
                          placeholder="Task name"
                          style={{
                            padding: '8px',
                            border: `2px solid ${colors.border}`,
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}
                        />
                        <input
                          type="text"
                          value={task.category}
                          onChange={(e) => updateStationTask(stationName, 'day2', index, 'category', e.target.value)}
                          placeholder="Category"
                          style={{
                            padding: '8px',
                            border: `2px solid ${colors.border}`,
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}
                        />
                        <input
                          type="number"
                          value={task.estimatedHours}
                          onChange={(e) => updateStationTask(stationName, 'day2', index, 'estimatedHours', e.target.value)}
                          placeholder="Hours"
                          step="0.5"
                          min="0"
                          style={{
                            padding: '8px',
                            border: `2px solid ${colors.border}`,
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}
                        />
                        <button
                          onClick={() => deleteStationTask(stationName, 'day2', index)}
                          style={{
                            padding: '8px',
                            background: '#dc3545',
                            color: colors.cardBg,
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
        </div>
      )}

      {/* Offline Tasks Section */}
      {activeSection === 'offline' && (
        <div>
          {/* Info Box */}
          <div style={{
            background: '#fff3cd',
            border: '2px solid #ffc107',
            borderRadius: '8px',
            padding: '16px',
            marginBottom: '30px'
          }}>
            <div style={{ fontWeight: '600', marginBottom: '8px', color: colors.textPrimary }}>
              🔧 Offline Tasks - How It Works:
            </div>
            <ul style={{ margin: 0, paddingLeft: '20px', color: colors.textSecondary }}>
              <li>These tasks must be completed BEFORE a pod can be assigned to a production line</li>
              <li>Examples: Cut Materials, Bend Materials, 8" Wall Plumbing, Pre-Assembly</li>
              <li>Tasks are completed off the production line (in prep area)</li>
              <li>Once all offline tasks are complete, pod is "Ready for Production"</li>
              <li>These tasks are automatically generated when a pod is created</li>
            </ul>
          </div>

          {/* Save Button */}
          <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button
              onClick={addOfflineTask}
              style={{
                padding: '12px 24px',
                background: '#28a745',
                color: colors.cardBg,
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: '600'
              }}
            >
              + Add Offline Task
            </button>
            <button
              onClick={handleSaveOfflineTasks}
              disabled={saving}
              style={{
                padding: '12px 24px',
                background: colors.primary,
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: saving ? 'not-allowed' : 'pointer',
                fontSize: '16px',
                fontWeight: '600',
                opacity: saving ? 0.6 : 1
              }}
            >
              {saving ? 'Saving...' : '💾 Save Offline Tasks'}
            </button>
          </div>

          {/* Offline Tasks List */}
          <div style={{
            background: colors.cardBg,
            padding: '30px',
            borderRadius: '8px',
            border: `1px solid ${colors.border}`,
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', color: colors.textPrimary }}>
              Pre-Production Task Templates
            </h3>

            {/* Column Headers */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '60px 2fr 1fr 100px 100px',
              gap: '12px',
              padding: '12px',
              fontWeight: '600',
              fontSize: '14px',
              color: colors.textSecondary,
              borderBottom: `2px solid ${colors.borderLight}`,
              marginBottom: '12px'
            }}>
              <div>Order</div>
              <div>Task Name</div>
              <div>Category</div>
              <div>Est. Hours</div>
              <div>Actions</div>
            </div>

            {offlineTaskTemplates.map((task, index) => (
              <div key={task.id} style={{
                padding: '16px 12px',
                background: colors.borderLight,
                borderRadius: '8px',
                marginBottom: '12px'
              }}>
                <div style={{ display: 'grid', gridTemplateColumns: '60px 2fr 1fr 100px 100px', gap: '12px', alignItems: 'center' }}>
                  <div style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '4px',
                    alignItems: 'center'
                  }}>
                    <button
                      onClick={() => moveOfflineTask(index, 'up')}
                      disabled={index === 0}
                      style={{
                        padding: '4px 8px',
                        background: index === 0 ? colors.borderLight : '#6c757d',
                        color: colors.cardBg,
                        border: 'none',
                        borderRadius: '4px',
                        cursor: index === 0 ? 'not-allowed' : 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      ▲
                    </button>
                    <span style={{ fontWeight: '600', fontSize: '16px' }}>#{task.order}</span>
                    <button
                      onClick={() => moveOfflineTask(index, 'down')}
                      disabled={index === offlineTaskTemplates.length - 1}
                      style={{
                        padding: '4px 8px',
                        background: index === offlineTaskTemplates.length - 1 ? colors.borderLight : '#6c757d',
                        color: colors.cardBg,
                        border: 'none',
                        borderRadius: '4px',
                        cursor: index === offlineTaskTemplates.length - 1 ? 'not-allowed' : 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      ▼
                    </button>
                  </div>
                  <input
                    type="text"
                    value={task.name}
                    onChange={(e) => updateOfflineTask(index, 'name', e.target.value)}
                    placeholder="Task name"
                    style={{
                      padding: '10px',
                      border: `2px solid ${colors.border}`,
                      borderRadius: '4px',
                      fontSize: '14px'
                    }}
                  />
                  <input
                    type="text"
                    value={task.category}
                    onChange={(e) => updateOfflineTask(index, 'category', e.target.value)}
                    placeholder="Category"
                    style={{
                      padding: '10px',
                      border: `2px solid ${colors.border}`,
                      borderRadius: '4px',
                      fontSize: '14px'
                    }}
                  />
                  <input
                    type="number"
                    value={task.estimatedHours}
                    onChange={(e) => updateOfflineTask(index, 'estimatedHours', e.target.value)}
                    placeholder="Hours"
                    step="0.5"
                    min="0"
                    style={{
                      padding: '10px',
                      border: `2px solid ${colors.border}`,
                      borderRadius: '4px',
                      fontSize: '14px'
                    }}
                  />
                  <button
                    onClick={() => deleteOfflineTask(index)}
                    style={{
                      padding: '10px',
                      background: '#dc3545',
                      color: colors.cardBg,
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}

            {offlineTaskTemplates.length === 0 && (
              <div style={{
                padding: '40px',
                textAlign: 'center',
                color: colors.textTertiary,
                fontStyle: 'italic'
              }}>
                No offline tasks configured. Click "+ Add Offline Task" to create one.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Theme Settings Section */}
      {activeSection === 'theme' && (
        <div>
          {/* Dark/Light Mode Toggle */}
          <div style={{
            background: colors.cardBg,
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '24px',
            border: `1px solid ${colors.border}`
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', color: colors.textPrimary }}>
              🌙 Light / Dark Mode
            </h3>
            <p style={{ color: colors.textSecondary, marginBottom: '20px' }}>
              Toggle between light and dark mode for your interface.
            </p>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <button
                onClick={toggleTheme}
                style={{
                  padding: '12px 32px',
                  background: colors.primary,
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  fontWeight: '600',
                  transition: 'all 0.3s'
                }}
              >
                {theme.includes('dark') ? '☀️ Switch to Light Mode' : '🌙 Switch to Dark Mode'}
              </button>
              <span style={{ color: colors.textSecondary, fontSize: '14px' }}>
                Current: {theme.includes('dark') ? 'Dark' : 'Light'} Mode
              </span>
            </div>
          </div>

          {/* Theme Variants */}
          <div style={{
            background: colors.cardBg,
            borderRadius: '12px',
            padding: '24px',
            border: `1px solid ${colors.border}`
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', color: colors.textPrimary }}>
              🎨 Theme Variant
            </h3>
            <p style={{ color: colors.textSecondary, marginBottom: '24px' }}>
              Choose your preferred color theme variant. Each variant provides a different color palette while maintaining the same overall design.
            </p>

            {/* Variant Selector */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '16px'
            }}>
              {availableVariants.map(v => (
                <button
                  key={v}
                  onClick={() => setThemeVariant(v)}
                  style={{
                    padding: '16px',
                    background: variant === v ? colors.primary : colors.cardBgHover,
                    color: variant === v ? 'white' : colors.textPrimary,
                    border: `2px solid ${variant === v ? colors.primary : colors.border}`,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '16px',
                    fontWeight: '600',
                    transition: 'all 0.3s',
                    textTransform: 'capitalize'
                  }}
                >
                  {v === 'default' ? '💜 Default' : v === 'blue' ? '🔵 Blue' : '💚 Green'}
                  {variant === v && (
                    <div style={{ fontSize: '14px', fontWeight: '400', marginTop: '6px' }}>
                      ✓ Active
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Variant Info */}
            <div style={{
              marginTop: '24px',
              padding: '16px',
              background: colors.cardBgHover,
              borderRadius: '8px',
              fontSize: '14px',
              color: colors.textSecondary,
              borderLeft: `4px solid ${colors.primary}`
            }}>
              <strong style={{ color: colors.textPrimary }}>Current Theme:</strong>
              <div style={{ marginTop: '8px' }}>
                Mode: <strong>{theme.includes('dark') ? 'Dark' : 'Light'}</strong> | Variant: <strong style={{ textTransform: 'capitalize' }}>{variant}</strong>
              </div>
              <div style={{ marginTop: '8px', fontSize: '13px', fontStyle: 'italic' }}>
                Your theme preference is automatically saved and will be restored on your next visit.
              </div>
            </div>
          </div>
        </div>
      )}
    </TabLayout>
  );
};

export default UnifiedSettings;
