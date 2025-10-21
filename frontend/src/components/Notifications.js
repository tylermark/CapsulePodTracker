import React, { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import apiClient, { handleApiCall } from '../utils/apiClient';
import moment from 'moment';
import { useTheme } from '../contexts/ThemeContext';
import { TabLayout } from './TabLayout';

const Notifications = () => {
  const { colors } = useTheme();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all'); // all, inspections, tasks, overdue, offline
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
    // Refresh every minute
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const [analyticsResult, podsResult, tasksResult, offlineTasksResult] = await Promise.all([
        handleApiCall(() => apiClient.get('/api/analytics/dashboard'), 'Loading analytics'),
        handleApiCall(() => apiClient.get('/api/pods'), 'Loading pods'),
        handleApiCall(() => apiClient.get('/api/detailed-tasks'), 'Loading tasks'),
        handleApiCall(() => apiClient.get('/api/offline-tasks'), 'Loading offline tasks')
      ]);

      const notifs = [];

      if (analyticsResult.success) {
        const analytics = analyticsResult.data;

        // Upcoming inspections
        analytics.upcomingInspections.forEach(inspection => {
          notifs.push({
            id: `inspection-${inspection.id}`,
            type: 'inspection',
            priority: inspection.daysUntil <= 2 ? 'high' : 'medium',
            title: `Inspection: ${inspection.id}`,
            message: `Inspection scheduled ${inspection.daysUntil === 0 ? 'today' : 
                     inspection.daysUntil === 1 ? 'tomorrow' : 
                     `in ${inspection.daysUntil} days`}`,
            date: inspection.inspectionDate,
            timestamp: moment().subtract(inspection.daysUntil, 'days')
          });
        });

        // Overdue tasks
        if (tasksResult.success) {
          const overdueTasks = tasksResult.data.filter(task => {
            if (task.status === 'Complete') return false;
            return moment(task.targetDate).isBefore(moment(), 'day');
          });

          overdueTasks.forEach(task => {
            const daysOverdue = moment().diff(moment(task.targetDate), 'days');
            notifs.push({
              id: `overdue-${task.id}`,
              type: 'overdue',
              priority: 'high',
              title: `Overdue: ${task.taskName}`,
              message: `${daysOverdue} day${daysOverdue > 1 ? 's' : ''} overdue • Pod: ${task.podId}`,
              date: task.targetDate,
              timestamp: moment(task.targetDate)
            });
          });
        }

        // Tasks due soon (next 3 days)
        if (tasksResult.success) {
          const dueSoon = tasksResult.data.filter(task => {
            if (task.status === 'Complete') return false;
            const daysUntil = moment(task.targetDate).diff(moment(), 'days');
            return daysUntil >= 0 && daysUntil <= 3;
          });

          dueSoon.forEach(task => {
            const daysUntil = moment(task.targetDate).diff(moment(), 'days');
            notifs.push({
              id: `due-${task.id}`,
              type: 'task',
              priority: daysUntil === 0 ? 'high' : 'medium',
              title: `Due ${daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `in ${daysUntil} days`}: ${task.taskName}`,
              message: `Pod: ${task.podId} • Assignee: ${task.assignee || 'Unassigned'}`,
              date: task.targetDate,
              timestamp: moment(task.targetDate)
            });
          });
        }

        // Pods with incomplete offline tasks
        if (offlineTasksResult.success && podsResult.success) {
          const offlineTasks = offlineTasksResult.data.tasks || offlineTasksResult.data || [];
          
          // Group by pod
          const podOfflineTasks = {};
          offlineTasks.forEach(task => {
            if (!podOfflineTasks[task.podId]) {
              podOfflineTasks[task.podId] = { total: 0, completed: 0, tasks: [] };
            }
            podOfflineTasks[task.podId].total++;
            if (task.status === 'Complete') {
              podOfflineTasks[task.podId].completed++;
            }
            podOfflineTasks[task.podId].tasks.push(task);
          });

          // Create notifications for pods with incomplete offline tasks
          Object.entries(podOfflineTasks).forEach(([podId, data]) => {
            if (data.completed < data.total) {
              const pod = podsResult.data.find(p => p.id === podId);
              if (pod && pod.status === 'Queued') {
                notifs.push({
                  id: `offline-${podId}`,
                  type: 'offline',
                  priority: data.completed === 0 ? 'high' : 'medium',
                  title: `Offline Tasks Pending: ${podId}`,
                  message: `${data.completed}/${data.total} offline tasks complete • Pod waiting in queue`,
                  date: moment(),
                  timestamp: moment()
                });
              }
            }
          });
        }
      }

      // Sort by priority and date
      notifs.sort((a, b) => {
        if (a.priority === 'high' && b.priority !== 'high') return -1;
        if (a.priority !== 'high' && b.priority === 'high') return 1;
        return moment(a.date).diff(moment(b.date));
      });

      setNotifications(notifs);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setLoading(false);
    }
  };

  const filteredNotifications = notifications.filter(notif => {
    if (filter === 'all') return true;
    if (filter === 'inspections') return notif.type === 'inspection';
    if (filter === 'tasks') return notif.type === 'task';
    if (filter === 'overdue') return notif.type === 'overdue';
    if (filter === 'offline') return notif.type === 'offline';
    return true;
  });

  const getIcon = (type) => {
    switch (type) {
      case 'inspection': return '🔍';
      case 'overdue': return '⚠️';
      case 'task': return '📋';
      case 'offline': return '🔧';
      default: return '🔔';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return '#dc3545';
      case 'medium': return '#ffc107';
      case 'low': return '#28a745';
      default: return '#6c757d';
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>🔔</div>
        <div style={{ fontSize: '18px', color: colors.textSecondary }}>Loading notifications...</div>
      </div>
    );
  }

  return (
    <TabLayout
      icon={<Bell size={28} />}
      title="Notifications & Alerts"
      description="Stay informed about upcoming inspections, due tasks, and overdue items"
    >

      {/* Filter Tabs */}
      <div style={{
        display: 'flex',
        gap: '12px',
        marginBottom: '24px',
        borderBottom: '2px solid #e9ecef',
        paddingBottom: '12px'
      }}>
        {[
          { key: 'all', label: 'All', count: notifications.length },
          { key: 'offline', label: 'Offline Tasks', count: notifications.filter(n => n.type === 'offline').length },
          { key: 'inspections', label: 'Inspections', count: notifications.filter(n => n.type === 'inspection').length },
          { key: 'tasks', label: 'Due Soon', count: notifications.filter(n => n.type === 'task').length },
          { key: 'overdue', label: 'Overdue', count: notifications.filter(n => n.type === 'overdue').length }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            style={{
              padding: '10px 20px',
              background: filter === tab.key ? colors.primary : colors.cardBg,
              color: filter === tab.key ? 'white' : colors.textPrimary,
              border: `2px solid ${filter === tab.key ? colors.primary : colors.border}`,
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              transition: 'all 0.2s'
            }}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* Notifications List */}
      {filteredNotifications.length === 0 ? (
        <div style={{
          background: colors.cardBg,
          padding: '60px 40px',
          borderRadius: '12px',
          textAlign: 'center',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>✓</div>
          <div style={{ fontSize: '18px', color: colors.textSecondary, fontWeight: '600' }}>All caught up!</div>
          <div style={{ fontSize: '14px', color: colors.textTertiary, marginTop: '8px' }}>
            No {filter !== 'all' ? filter : ''} notifications at this time
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredNotifications.map(notif => (
            <div
              key={notif.id}
              style={{
                background: colors.cardBg,
                padding: '20px',
                borderRadius: '12px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                borderLeft: `4px solid ${getPriorityColor(notif.priority)}`,
                display: 'flex',
                gap: '16px',
                alignItems: 'flex-start',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.15)'}
              onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)'}
            >
              <div style={{ fontSize: '32px', flexShrink: 0 }}>
                {getIcon(notif.type)}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: '8px'
                }}>
                  <div style={{ fontWeight: '600', fontSize: '16px', color: colors.textPrimary }}>
                    {notif.title}
                  </div>
                  <div style={{
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '11px',
                    fontWeight: '600',
                    background: notif.priority === 'high' ? '#fff3cd' : '#d1ecf1',
                    color: notif.priority === 'high' ? '#856404' : '#0c5460'
                  }}>
                    {notif.priority.toUpperCase()}
                  </div>
                </div>
                <div style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '8px' }}>
                  {notif.message}
                </div>
                <div style={{ fontSize: '12px', color: colors.textTertiary }}>
                  📅 {moment(notif.date).format('MMM DD, YYYY')}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary Stats */}
      <div style={{
        marginTop: '30px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px'
      }}>
        <div style={{
          background: colors.cardBg,
          padding: '20px',
          borderRadius: '12px',
          border: `1px solid ${colors.border}`,
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#dc3545' }}>
            {notifications.filter(n => n.priority === 'high').length}
          </div>
          <div style={{ fontSize: '14px', color: colors.textSecondary, marginTop: '4px' }}>High Priority</div>
        </div>
        <div style={{
          background: colors.cardBg,
          padding: '20px',
          borderRadius: '12px',
          border: `1px solid ${colors.border}`,
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#ffc107' }}>
            {notifications.filter(n => n.type === 'inspection').length}
          </div>
          <div style={{ fontSize: '14px', color: colors.textSecondary, marginTop: '4px' }}>Upcoming Inspections</div>
        </div>
        <div style={{
          background: colors.cardBg,
          padding: '20px',
          borderRadius: '12px',
          border: `1px solid ${colors.border}`,
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: colors.primary }}>
            {notifications.filter(n => n.type === 'task').length}
          </div>
          <div style={{ fontSize: '14px', color: colors.textSecondary, marginTop: '4px' }}>Tasks Due Soon</div>
        </div>
        <div style={{
          background: colors.cardBg,
          padding: '20px',
          borderRadius: '12px',
          border: `1px solid ${colors.border}`,
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#ff6b6b' }}>
            {notifications.filter(n => n.type === 'offline').length}
          </div>
          <div style={{ fontSize: '14px', color: colors.textSecondary, marginTop: '4px' }}>Pods Pending Offline Tasks</div>
        </div>
      </div>
    </TabLayout>
  );
};

export default Notifications;
