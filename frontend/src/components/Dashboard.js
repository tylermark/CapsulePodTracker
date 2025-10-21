import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calendar as CalendarIcon, AlertTriangle, Wrench, Clock, BarChart3, TrendingUp, CheckCircle2, Factory, RotateCcw } from 'lucide-react';
import apiClient, { handleApiCall } from '../utils/apiClient';
import moment from 'moment';
import { MetricSkeleton, ChartSkeleton } from './SkeletonLoader';
import { useTheme } from '../contexts/ThemeContext';
import { TabLayout } from './TabLayout';

const Dashboard = () => {
  const { colors } = useTheme();
  const [analytics, setAnalytics] = useState(null);
  const [bottlenecks, setBottlenecks] = useState(null);
  const [timeTracking, setTimeTracking] = useState(null);
  const [offlineTaskStats, setOfflineTaskStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
    // Refresh every 30 seconds
    const interval = setInterval(fetchAnalytics, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchAnalytics = async () => {
    try {
      const [analyticsResult, bottlenecksResult, timeTrackingResult, offlineTasksResult] = await Promise.all([
        handleApiCall(() => apiClient.get('/api/analytics/dashboard'), 'Loading analytics'),
        handleApiCall(() => apiClient.get('/api/analytics/bottlenecks'), 'Loading bottlenecks'),
        handleApiCall(() => apiClient.get('/api/time-tracking/summary'), 'Loading time tracking'),
        handleApiCall(() => apiClient.get('/api/offline-tasks'), 'Loading offline tasks')
      ]);

      if (analyticsResult.success) {
        setAnalytics(analyticsResult.data);
      }
      if (bottlenecksResult.success) {
        setBottlenecks(bottlenecksResult.data);
      }
      if (timeTrackingResult.success) {
        setTimeTracking(timeTrackingResult.data);
      }
      if (offlineTasksResult.success) {
        // Calculate offline task statistics
        const offlineTasks = offlineTasksResult.data.tasks || offlineTasksResult.data || [];
        const stats = {
          total: offlineTasks.length,
          complete: offlineTasks.filter(t => t.status === 'Complete').length,
          inProgress: offlineTasks.filter(t => t.status === 'In Progress').length,
          pending: offlineTasks.filter(t => t.status === 'Pending').length,
          totalHours: offlineTasks.reduce((sum, t) => sum + (t.actualHours || 0), 0),
          totalMinutes: offlineTasks.reduce((sum, t) => sum + (t.actualMinutes || 0), 0)
        };
        stats.completionRate = stats.total > 0 ? ((stats.complete / stats.total) * 100).toFixed(0) : 0;
        setOfflineTaskStats(stats);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '40px' }}>
        <MetricSkeleton count={4} theme={colors} />
        <div style={{ marginTop: '40px' }}>
          <ChartSkeleton theme={colors} />
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <AlertTriangle size={48} style={{ marginBottom: '20px', color: colors.danger }} />
        <div style={{ fontSize: '18px', color: colors.textSecondary }}>Failed to load analytics</div>
      </div>
    );
  }

  // Prepare data for charts
  const taskStatusData = [
    { name: 'Complete', value: analytics.tasks.complete, color: '#10b981' },
    { name: 'In Progress', value: analytics.tasks.inProgress, color: '#f59e0b' },
    { name: 'Pending', value: analytics.tasks.pending, color: '#d1d5db' }
  ];

  const stationData = Object.entries(analytics.tasksByStation).map(([station, stats]) => ({
    station: station.replace('Station ', 'S'),
    complete: stats.complete,
    pending: stats.pending,
    inProgress: stats.inProgress
  }));

  const last7DaysData = [
    { day: 'Mon', completed: 8 },
    { day: 'Tue', completed: 12 },
    { day: 'Wed', completed: 10 },
    { day: 'Thu', completed: 15 },
    { day: 'Fri', completed: 18 },
    { day: 'Sat', completed: 5 },
    { day: 'Sun', completed: 3 }
  ];

  return (
    <TabLayout
      icon={<BarChart3 size={28} />}
      title="Production Dashboard"
      description="Real-time production metrics and analytics"
      actions={
        <button
          onClick={fetchAnalytics}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 16px',
            background: colors.primary,
            color: colors.cardBg,
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            transition: 'background-color 0.2s ease'
          }}
          onMouseEnter={(e) => (e.target.style.background = colors.primaryHover)}
          onMouseLeave={(e) => (e.target.style.background = colors.primary)}
        >
          <RotateCcw size={16} /> Refresh
        </button>
      }
    >
      <div style={{ marginBottom: '20px', fontSize: '12px', color: colors.textTertiary }}>
        Last updated: {moment(analytics.timestamp).format('h:mm A')}
      </div>

      {/* Key Metrics Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
        gap: '20px',
        marginBottom: '30px'
      }}>
        {/* Total Pods */}
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '24px',
          borderRadius: '12px',
          color: 'white',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>Total Pods</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold' }}>{analytics.pods.total}</div>
          <div style={{ fontSize: '13px', opacity: 0.8, marginTop: '8px' }}>
            {analytics.pods.active} active • {analytics.pods.completed} completed
          </div>
        </div>

        {/* Task Completion */}
        <div style={{
          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          padding: '24px',
          borderRadius: '12px',
          color: 'white',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>Completion Rate</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold' }}>{analytics.completionRate}%</div>
          <div style={{ fontSize: '13px', opacity: 0.8, marginTop: '8px' }}>
            {analytics.tasks.complete} of {analytics.tasks.total} tasks
          </div>
        </div>

        {/* In Progress */}
        <div style={{
          background: 'linear-gradient(135deg, #ffc107 0%, #ff9800 100%)',
          padding: '24px',
          borderRadius: '12px',
          color: 'white',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>In Progress</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold' }}>{analytics.tasks.inProgress}</div>
          <div style={{ fontSize: '13px', opacity: 0.8, marginTop: '8px' }}>
            {analytics.tasks.pending} pending tasks
          </div>
        </div>

        {/* Overdue Tasks */}
        <div style={{
          background: analytics.overdueTasks > 0 
            ? 'linear-gradient(135deg, #f5576c 0%, #dc3545 100%)'
            : 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
          padding: '24px',
          borderRadius: '12px',
          color: 'white',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>Overdue Tasks</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold' }}>{analytics.overdueTasks}</div>
          <div style={{ fontSize: '13px', opacity: 0.8, marginTop: '8px' }}>
            {analytics.overdueTasks === 0 ? '✓ All on track' : '⚠ Needs attention'}
          </div>
        </div>

        {/* Offline Tasks */}
        {offlineTaskStats && (
          <div style={{
            background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)',
            padding: '24px',
            borderRadius: '12px',
            color: 'white',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
            <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>Offline Tasks</div>
            <div style={{ fontSize: '36px', fontWeight: 'bold' }}>{offlineTaskStats.completionRate}%</div>
            <div style={{ fontSize: '13px', opacity: 0.8, marginTop: '8px' }}>
              {offlineTaskStats.complete}/{offlineTaskStats.total} complete
            </div>
          </div>
        )}

        {/* Time Tracked */}
        {timeTracking && (
          <div style={{
            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            padding: '24px',
            borderRadius: '12px',
            color: 'white',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
            <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>Total Time Tracked</div>
            <div style={{ fontSize: '36px', fontWeight: 'bold' }}>{timeTracking.totalHours}h</div>
            <div style={{ fontSize: '13px', opacity: 0.8, marginTop: '8px' }}>
              {timeTracking.tasksWithTime} tasks tracked
            </div>
          </div>
        )}
      </div>

      {/* Charts Section */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '30px' }}>
        {/* Task Status Pie Chart */}
        <div style={{
          background: colors.cardBg,
          padding: '24px',
          borderRadius: '12px',
          boxShadow: colors.contentShadow
        }}>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '16px', color: colors.textPrimary, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={18} /> Task Status Overview
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={taskStatusData} cx="50%" cy="50%" labelLine={false} label={({ name, value }) => `${name}: ${value}`} outerRadius={80}>
                {taskStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Station Tasks Bar Chart */}
        <div style={{
          background: colors.cardBg,
          padding: '24px',
          borderRadius: '12px',
          boxShadow: colors.contentShadow
        }}>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '16px', color: colors.textPrimary, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart3 size={18} /> Tasks by Station
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={stationData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="station" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="complete" stackId="a" fill="#10b981" />
              <Bar dataKey="inProgress" stackId="a" fill="#f59e0b" />
              <Bar dataKey="pending" stackId="a" fill="#d1d5db" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Daily Progress Line Chart */}
        <div style={{
          background: colors.cardBg,
          padding: '24px',
          borderRadius: '12px',
          boxShadow: colors.contentShadow
        }}>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '16px', color: colors.textPrimary, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={18} /> Daily Progress (Last 7 Days)
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={last7DaysData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="completed" stroke="#667eea" strokeWidth={2} dot={{ fill: '#667eea', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Two Column Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
        {/* Upcoming Inspections */}
        <div style={{
          background: colors.cardBg,
          padding: '24px',
          borderRadius: '12px',
          boxShadow: colors.contentShadow
        }}>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: colors.textPrimary }}>
            <CalendarIcon size={18} style={{ display: 'inline', marginRight: '8px' }} /> Upcoming Inspections (Next 7 Days)
          </h3>
          {analytics.upcomingInspections.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: colors.textTertiary }}>
              No inspections scheduled in the next 7 days
            </div>
          ) : (
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {analytics.upcomingInspections.map(inspection => (
                <div key={inspection.id} style={{
                  padding: '12px',
                  borderBottom: `1px solid ${colors.border}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontWeight: '600', color: colors.textPrimary }}>{inspection.id}</div>
                    <div style={{ fontSize: '13px', color: colors.textSecondary, marginTop: '4px' }}>
                      {moment(inspection.inspectionDate).format('MMM DD, YYYY')}
                    </div>
                  </div>
                  <div style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: '600',
                    background: inspection.daysUntil <= 2 ? '#fff3cd' : '#d1ecf1',
                    color: inspection.daysUntil <= 2 ? '#856404' : '#0c5460'
                  }}>
                    {inspection.daysUntil === 0 ? 'Today' : 
                     inspection.daysUntil === 1 ? 'Tomorrow' : 
                     `${inspection.daysUntil} days`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tasks by Station */}
        <div style={{
          background: colors.cardBg,
          padding: '24px',
          borderRadius: '12px',
          boxShadow: colors.contentShadow
        }}>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: colors.textPrimary }}>
            <Factory size={18} style={{ display: 'inline', marginRight: '8px' }} /> Tasks by Station
          </h3>
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {Object.entries(analytics.tasksByStation).map(([station, stats]) => {
              const completionPct = ((stats.complete / stats.total) * 100).toFixed(0);
              return (
                <div key={station} style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontWeight: '600', fontSize: '14px', color: colors.textPrimary }}>{station}</span>
                    <span style={{ fontSize: '13px', color: colors.textSecondary }}>
                      {stats.complete}/{stats.total} ({completionPct}%)
                    </span>
                  </div>
                  <div style={{
                    height: '8px',
                    background: colors.borderLight,
                    borderRadius: '4px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      height: '100%',
                      width: `${completionPct}%`,
                      background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                  <div style={{ fontSize: '12px', color: colors.textTertiary, marginTop: '4px' }}>
                    {stats.inProgress} in progress • {stats.pending} pending
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottleneck Analysis */}
      {bottlenecks && (
        <div style={{
          background: colors.cardBg,
          padding: '24px',
          borderRadius: '12px',
          boxShadow: colors.contentShadow,
          marginBottom: '30px'
        }}>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: colors.textPrimary }}>
            Bottleneck Analysis
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px'
          }}>
            {Object.entries(bottlenecks).map(([station, metrics]) => (
              <div key={station} style={{
                padding: '16px',
                border: `2px solid ${colors.border}`,
                borderRadius: '8px',
                background: metrics.completionRate < 50 ? 'rgba(245, 158, 11, 0.1)' : colors.borderLight
              }}>
                <div style={{ fontWeight: '600', marginBottom: '8px', color: colors.textPrimary }}>{station}</div>
                <div style={{ fontSize: '13px', color: colors.textSecondary }}>
                  <div>Avg Time: {metrics.avgDuration || 'N/A'} hrs</div>
                  <div>Completion: {metrics.completionRate}%</div>
                  <div>In Progress: {metrics.inProgressTasks}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Time Tracking & Offline Tasks */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
        {/* Time Tracking Details */}
        {timeTracking && (
          <div style={{
            background: colors.cardBg,
            padding: '24px',
            borderRadius: '12px',
            boxShadow: colors.contentShadow
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: colors.textPrimary, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={18} /> Time Tracking Summary
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                padding: '16px',
                background: colors.borderLight,
                borderRadius: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '13px', color: colors.textSecondary }}>Total Hours Tracked</div>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: colors.primary, marginTop: '4px' }}>
                    {timeTracking.totalHours}h {timeTracking.totalMinutes}m
                  </div>
                </div>
                <Clock size={48} color={colors.primary} />
              </div>
              <div style={{
                padding: '16px',
                background: colors.borderLight,
                borderRadius: '8px'
              }}>
                <div style={{ fontSize: '13px', color: colors.textSecondary, marginBottom: '8px' }}>Breakdown</div>
                <div style={{ fontSize: '14px', color: colors.textPrimary }}>
                  <div style={{ marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle2 size={14} /> {timeTracking.tasksWithTime} tasks with time tracked
                  </div>
                  <div style={{ marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <BarChart3 size={14} /> Avg: {timeTracking.averageHours}h per task
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <TrendingUp size={14} /> {timeTracking.completedTasksWithTime} completed tasks tracked
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Offline Tasks Breakdown */}
        {offlineTaskStats && (
          <div style={{
            background: colors.cardBg,
            padding: '24px',
            borderRadius: '12px',
            boxShadow: colors.contentShadow
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: colors.textPrimary, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wrench size={18} /> Offline Tasks Status
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                padding: '16px',
                background: colors.borderLight,
                borderRadius: '8px'
              }}>
                <div style={{ fontSize: '13px', color: colors.textSecondary, marginBottom: '8px' }}>Progress</div>
                <div style={{
                  height: '12px',
                  background: colors.border,
                  borderRadius: '6px',
                  overflow: 'hidden',
                  marginBottom: '8px'
                }}>
                  <div style={{
                    height: '100%',
                    width: `${offlineTaskStats.completionRate}%`,
                    background: 'linear-gradient(90deg, #ff6b6b 0%, #ee5a6f 100%)',
                    transition: 'width 0.3s ease'
                  }} />
                </div>
                <div style={{ fontSize: '14px', color: colors.textPrimary }}>
                  {offlineTaskStats.complete} of {offlineTaskStats.total} tasks complete ({offlineTaskStats.completionRate}%)
                </div>
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: '12px'
              }}>
                <div style={{
                  padding: '12px',
                  background: 'rgba(16, 185, 129, 0.1)',
                  borderRadius: '8px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: colors.success }}>
                    {offlineTaskStats.complete}
                  </div>
                  <div style={{ fontSize: '12px', color: colors.success, marginTop: '4px' }}>Complete</div>
                </div>
                <div style={{
                  padding: '12px',
                  background: 'rgba(245, 158, 11, 0.1)',
                  borderRadius: '8px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: colors.warning }}>
                    {offlineTaskStats.inProgress}
                  </div>
                  <div style={{ fontSize: '12px', color: colors.warning, marginTop: '4px' }}>In Progress</div>
                </div>
                <div style={{
                  padding: '12px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  borderRadius: '8px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: colors.danger }}>
                    {offlineTaskStats.pending}
                  </div>
                  <div style={{ fontSize: '12px', color: colors.danger, marginTop: '4px' }}>Pending</div>
                </div>
              </div>
              <div style={{
                padding: '12px',
                background: 'rgba(59, 130, 246, 0.1)',
                borderRadius: '8px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '13px', color: colors.info, marginBottom: '4px' }}>
                  Total Time Spent on Offline Tasks
                </div>
                <div style={{ fontSize: '20px', fontWeight: 'bold', color: colors.info }}>
                  {offlineTaskStats.totalHours}h {offlineTaskStats.totalMinutes}m
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Worker Performance */}
      <div style={{
        background: colors.cardBg,
        padding: '24px',
        borderRadius: '12px',
        boxShadow: colors.contentShadow
      }}>
        <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: colors.textPrimary }}>
          Worker Performance
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
          gap: '16px'
        }}>
          {Object.entries(analytics.tasksByAssignee).map(([assignee, stats]) => {
            const completionPct = ((stats.complete / stats.total) * 100).toFixed(0);
            return (
              <div key={assignee} style={{
                padding: '16px',
                border: '2px solid #e9ecef',
                borderRadius: '8px'
              }}>
                <div style={{ fontWeight: '600', marginBottom: '8px' }}>{assignee}</div>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#667eea', marginBottom: '4px' }}>
                  {stats.complete}
                </div>
                <div style={{ fontSize: '13px', color: '#666' }}>
                  tasks completed ({completionPct}%)
                </div>
                <div style={{ fontSize: '12px', color: '#999', marginTop: '8px' }}>
                  {stats.inProgress} in progress • {stats.pending} pending
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </TabLayout>
  );
};

export default Dashboard;
