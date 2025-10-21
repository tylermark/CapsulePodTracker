import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import apiClient, { handleApiCall } from '../utils/apiClient';
import moment from 'moment';
import { useTheme } from '../contexts/ThemeContext';
import { TabLayout } from './TabLayout';

const Calendar = () => {
  const { colors } = useTheme();
  const [pods, setPods] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(moment());
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedPod, setSelectedPod] = useState(null);
  const [newInspectionDate, setNewInspectionDate] = useState('');

  useEffect(() => {
    fetchPods();
  }, []);

  const fetchPods = async () => {
    try {
      const result = await handleApiCall(() => apiClient.get('/api/pods'), 'Loading pods');
      if (result.success) {
        setPods(result.data);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching pods:', error);
      setLoading(false);
    }
  };

  const getDaysInMonth = () => {
    const startOfMonth = currentMonth.clone().startOf('month');
    const endOfMonth = currentMonth.clone().endOf('month');
    const startDate = startOfMonth.clone().startOf('week');
    const endDate = endOfMonth.clone().endOf('week');

    const days = [];
    let day = startDate.clone();

    while (day.isSameOrBefore(endDate)) {
      days.push(day.clone());
      day.add(1, 'day');
    }

    return days;
  };

  const getPodsForDate = (date) => {
    return pods.filter(pod => 
      moment(pod.inspectionDate).format('YYYY-MM-DD') === date.format('YYYY-MM-DD')
    );
  };

  const handleReschedule = async () => {
    if (!selectedPod || !newInspectionDate) return;

    try {
      const result = await handleApiCall(
        () => apiClient.put(`/api/pods/${selectedPod.id}`, {
          inspectionDate: newInspectionDate
        }),
        'Rescheduling inspection'
      );

      if (result.success) {
        await fetchPods();
        setShowRescheduleModal(false);
        setSelectedPod(null);
        setNewInspectionDate('');
      }
    } catch (error) {
      console.error('Error rescheduling:', error);
      alert('Failed to reschedule inspection');
    }
  };

  const days = getDaysInMonth();
  const today = moment();

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>📅</div>
        <div style={{ fontSize: '18px', color: colors.textSecondary }}>Loading calendar...</div>
      </div>
    );
  }

  return (
    <TabLayout
      icon={<CalendarIcon size={28} />}
      title="Inspection Calendar"
      description="View and manage inspection schedules"
      actions={
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            onClick={() => setCurrentMonth(currentMonth.clone().subtract(1, 'month'))}
            style={{
              padding: '10px 16px',
              background: colors.cardBg,
              border: `2px solid ${colors.border}`,
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            ← Prev
          </button>
          <div style={{ fontSize: '18px', fontWeight: '600', minWidth: '150px', textAlign: 'center' }}>
            {currentMonth.format('MMMM YYYY')}
          </div>
          <button
            onClick={() => setCurrentMonth(currentMonth.clone().add(1, 'month'))}
            style={{
              padding: '10px 16px',
              background: colors.cardBg,
              border: `2px solid ${colors.border}`,
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            Next →
          </button>
          <button
            onClick={() => setCurrentMonth(moment())}
            style={{
              padding: '10px 16px',
              background: colors.primary,
              color: colors.cardBg,
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600'
            }}
          >
            Today
          </button>
        </div>
      }
    >

      {/* Calendar Grid */}
      <div style={{
        background: colors.cardBg,
        borderRadius: '12px',
        padding: '20px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        {/* Day Headers */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: '8px',
          marginBottom: '12px'
        }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} style={{
              textAlign: 'center',
              fontWeight: '600',
              color: colors.textSecondary,
              padding: '8px',
              fontSize: '14px'
            }}>
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: '8px'
        }}>
          {days.map((day, index) => {
            const isCurrentMonth = day.month() === currentMonth.month();
            const isToday = day.isSame(today, 'day');
            const podsOnDay = getPodsForDate(day);
            const hasInspections = podsOnDay.length > 0;

            return (
              <div
                key={index}
                onClick={() => hasInspections && setSelectedDate(day)}
                style={{
                  minHeight: '100px',
                  padding: '8px',
                  border: isToday ? `2px solid ${colors.primary}` : `1px solid ${colors.borderLight}`,
                  borderRadius: '8px',
                  background: !isCurrentMonth ? colors.borderLight : hasInspections ? '#e7f3ff' : colors.cardBg,
                  cursor: hasInspections ? 'pointer' : 'default',
                  opacity: isCurrentMonth ? 1 : 0.5,
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => hasInspections && (e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)')}
                onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
              >
                <div style={{
                  fontWeight: isToday ? 'bold' : '600',
                  color: isToday ? colors.primary : colors.textPrimary,
                  marginBottom: '6px',
                  fontSize: '14px'
                }}>
                  {day.format('D')}
                </div>
                {podsOnDay.map(pod => (
                  <div
                    key={pod.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPod(pod);
                      setNewInspectionDate(moment(pod.inspectionDate).format('YYYY-MM-DD'));
                      setShowRescheduleModal(true);
                    }}
                    style={{
                      padding: '4px 6px',
                      background: colors.primary,
                      color: colors.cardBg,
                      borderRadius: '4px',
                      fontSize: '11px',
                      marginBottom: '4px',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                    title={`Click to reschedule ${pod.id}`}
                  >
                    🔍 {pod.id}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div style={{
        marginTop: '20px',
        padding: '16px',
        background: colors.cardBg,
        borderRadius: '8px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        display: 'flex',
        gap: '24px',
        alignItems: 'center'
      }}>
        <div style={{ fontWeight: '600', color: colors.textSecondary }}>Legend:</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '20px', height: '20px', background: '#e7f3ff', border: `1px solid ${colors.border}`, borderRadius: '4px' }} />
          <span style={{ fontSize: '14px' }}>Has Inspections</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '20px', height: '20px', border: `2px solid ${colors.primary}`, borderRadius: '4px' }} />
          <span style={{ fontSize: '14px' }}>Today</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ padding: '4px 8px', background: colors.primary, color: colors.cardBg, borderRadius: '4px', fontSize: '11px', fontWeight: '600' }}>
            🔍 Pod
          </div>
          <span style={{ fontSize: '14px' }}>Click to reschedule</span>
        </div>
      </div>

      {/* Reschedule Modal */}
      {showRescheduleModal && selectedPod && (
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
            maxWidth: '500px',
            width: '90%',
            boxShadow: '0 8px 16px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '20px' }}>
              📅 Reschedule Inspection
            </h3>
            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontWeight: '600', marginBottom: '8px' }}>Pod: {selectedPod.id}</div>
              <div style={{ fontSize: '14px', color: colors.textSecondary }}>
                Current Date: {moment(selectedPod.inspectionDate).format('MMM DD, YYYY')}
              </div>
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px' }}>
                New Inspection Date:
              </label>
              <input
                type="date"
                value={newInspectionDate}
                onChange={(e) => setNewInspectionDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: `2px solid ${colors.border}`,
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowRescheduleModal(false);
                  setSelectedPod(null);
                  setNewInspectionDate('');
                }}
                style={{
                  padding: '10px 20px',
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
              <button
                onClick={handleReschedule}
                style={{
                  padding: '10px 20px',
                  background: colors.primary,
                  color: colors.cardBg,
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600'
                }}
              >
                Reschedule
              </button>
            </div>
          </div>
        </div>
      )}
    </TabLayout>
  );
};

export default Calendar;
