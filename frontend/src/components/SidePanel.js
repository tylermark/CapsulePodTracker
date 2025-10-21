import React, { useState, useEffect } from 'react';
import axios from 'axios';
import moment from 'moment';

const SidePanel = ({ selectedDate, appInfo, startDate }) => {
  const [delays, setDelays] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedDate && selectedDate.date) {
      fetchDateData(selectedDate.date);
    }
  }, [selectedDate]);

  const fetchDateData = async (date) => {
    try {
      setLoading(true);
      const [delaysResponse, tasksResponse] = await Promise.all([
        axios.get(`/api/delays/${date}`),
        axios.get(`/api/tasks/${date}`)
      ]);
      setDelays(delaysResponse.data);
      setTasks(tasksResponse.data);
    } catch (error) {
      console.error('Error fetching date data:', error);
      setDelays([]);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  const getCompletionInfo = (line) => {
    if (!startDate) return null;
    
    const start = moment(startDate);
    const daysSinceStart = moment().diff(start, 'days');
    const isEvenDay = daysSinceStart % 2 === 0;
    
    if (line === 'A') {
      return isEvenDay ? 'Completion Day' : 'Non-completion Day';
    } else {
      return !isEvenDay ? 'Completion Day' : 'Non-completion Day';
    }
  };

  return (
    <div className="side-panel">
      <h3>📊 Information Panel</h3>

      {/* App Info */}
      {appInfo && (
        <div className="info-section">
          <h4>System Overview</h4>
          <div className="info-item">
            <span>Start Date:</span>
            <span>{moment(appInfo.startDate).format('MMM DD, YYYY')}</span>
          </div>
          <div className="info-item">
            <span>Total Pods:</span>
            <span>{appInfo.totalPods}</span>
          </div>
          <div className="info-item">
            <span>Tracked Delays:</span>
            <span>{appInfo.totalDelays}</span>
          </div>
          <div className="info-item">
            <span>Tracked Tasks:</span>
            <span>{appInfo.totalTasks}</span>
          </div>
        </div>
      )}

      {/* Line Completion Schedule */}
      <div className="info-section">
        <h4>Completion Schedule</h4>
        <div style={{ fontSize: '14px', lineHeight: '1.5' }}>
          <p><strong>Line A:</strong> Completes on even days (Mon, Wed, Fri...)</p>
          <p><strong>Line B:</strong> Completes on odd days (Tue, Thu, Sat...)</p>
          <p style={{ marginTop: '10px', fontSize: '12px', color: '#666' }}>
            * Relative to start date Oct 17, 2025 (Day 0)
          </p>
        </div>
      </div>

      {/* Selected Date Info */}
      {selectedDate ? (
        <div className="info-section">
          <h4>Selected Cell</h4>
          <div className="info-item">
            <span>Date:</span>
            <span>{moment(selectedDate.date).format('MMM DD, YYYY')}</span>
          </div>
          <div className="info-item">
            <span>Day:</span>
            <span>{moment(selectedDate.date).format('dddd')}</span>
          </div>
          <div className="info-item">
            <span>Line:</span>
            <span>{selectedDate.line}</span>
          </div>
          <div className="info-item">
            <span>Station:</span>
            <span>{selectedDate.station}</span>
          </div>
          <div className="info-item">
            <span>Line Status:</span>
            <span style={{ 
              color: getCompletionInfo(selectedDate.line) === 'Completion Day' ? '#28a745' : '#6c757d',
              fontWeight: '600'
            }}>
              {getCompletionInfo(selectedDate.line)}
            </span>
          </div>

          {loading && <p style={{ color: '#666', fontSize: '14px' }}>Loading details...</p>}

          {/* Delays for selected date */}
          {delays.length > 0 && (
            <div style={{ marginTop: '15px' }}>
              <h5 style={{ margin: '0 0 10px 0', color: '#dc3545' }}>⚠️ Delays</h5>
              {delays.map((delay, index) => (
                <div key={index} style={{ 
                  padding: '8px', 
                  backgroundColor: '#f8d7da', 
                  borderRadius: '3px', 
                  marginBottom: '5px',
                  fontSize: '12px'
                }}>
                  <div><strong>Line {delay.line} - Station {delay.station}</strong></div>
                  <div>Duration: {delay.delayHours} hours</div>
                  <div>Reason: {delay.reason}</div>
                </div>
              ))}
            </div>
          )}

          {/* Tasks for selected date */}
          {tasks.length > 0 && (
            <div style={{ marginTop: '15px' }}>
              <h5 style={{ margin: '0 0 10px 0', color: '#007bff' }}>📋 Tasks</h5>
              {tasks.map((task, index) => (
                <div key={index} style={{ 
                  padding: '8px', 
                  backgroundColor: '#d1ecf1', 
                  borderRadius: '3px', 
                  marginBottom: '5px',
                  fontSize: '12px'
                }}>
                  <div><strong>{task.taskId}</strong></div>
                  <div>Line {task.line} - Station {task.station}</div>
                  <div>{task.description}</div>
                  <div>Duration: {task.duration}</div>
                </div>
              ))}
            </div>
          )}

          {!loading && delays.length === 0 && tasks.length === 0 && (
            <p style={{ color: '#666', fontSize: '14px', marginTop: '10px' }}>
              No delays or tasks recorded for this date.
            </p>
          )}
        </div>
      ) : (
        <div className="info-section">
          <h4>Cell Details</h4>
          <p style={{ color: '#666', fontSize: '14px' }}>
            Click on any cell in the matrix to view detailed information about delays and tasks.
          </p>
        </div>
      )}

      {/* Production Rules */}
      <div className="info-section">
        <h4>Production Rules</h4>
        <div style={{ fontSize: '12px', lineHeight: '1.4' }}>
          <ul style={{ margin: '0', paddingLeft: '15px' }}>
            <li>Pods start at Station 1 and advance daily</li>
            <li>Each pod takes 5 days to complete (Stations 1-5)</li>
            <li>Line A completes pods on even days</li>
            <li>Line B completes pods on odd days</li>
            <li>Pods remain at Station 5 until completion day</li>
          </ul>
        </div>
      </div>

      {/* Excel Upload Instructions */}
      <div className="info-section">
        <h4>Excel Data Format</h4>
        <div style={{ fontSize: '12px', lineHeight: '1.4' }}>
          <p><strong>Delays Sheet:</strong></p>
          <ul style={{ margin: '0 0 10px 0', paddingLeft: '15px' }}>
            <li>Date, Line, Station, DelayHours, Reason</li>
          </ul>
          <p><strong>Tasks Sheet:</strong></p>
          <ul style={{ margin: '0', paddingLeft: '15px' }}>
            <li>Date, Line, Station, TaskID, Description, Duration</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SidePanel;