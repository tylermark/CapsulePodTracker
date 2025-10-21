import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import moment from 'moment';

const TimelineChart = ({ data }) => {
  if (!data || data.length === 0) {
    return <div className="loading">Loading timeline data...</div>;
  }

  // Process data for cumulative completions
  const processedData = data.map((item, index) => {
    const cumulativeCompleted = data.slice(0, index + 1)
      .reduce((sum, d) => sum + d.completed, 0);
    
    return {
      ...item,
      cumulativeCompleted,
      formattedDate: moment(item.date).format('MM/DD'),
      dayOfWeek: moment(item.date).format('ddd')
    };
  });

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          backgroundColor: 'white',
          padding: '10px',
          border: '1px solid #ccc',
          borderRadius: '5px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <p style={{ margin: '0 0 5px 0', fontWeight: 'bold' }}>
            {moment(data.date).format('MMMM DD, YYYY')} ({data.dayOfWeek})
          </p>
          <p style={{ margin: '0', color: '#8884d8' }}>
            Daily Completions: {data.completed}
          </p>
          <p style={{ margin: '0', color: '#82ca9d' }}>
            Total Completed: {data.cumulativeCompleted}
          </p>
          <p style={{ margin: '0', fontSize: '12px', color: '#666' }}>
            Day {data.dayNumber} since start
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div>
      <h2>📈 Pod Completion Timeline</h2>
      
      {/* Daily Completions Bar Chart */}
      <div style={{ marginBottom: '30px' }}>
        <h3 style={{ marginBottom: '15px', color: '#666' }}>Daily Completions</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={processedData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="formattedDate" 
              tick={{ fontSize: 12 }}
              interval={Math.floor(processedData.length / 10)}
            />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} />
            <Bar 
              dataKey="completed" 
              fill="#8884d8" 
              name="Daily Completions"
              radius={[2, 2, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Cumulative Completions Line Chart */}
      <div>
        <h3 style={{ marginBottom: '15px', color: '#666' }}>Cumulative Completions</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={processedData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="formattedDate" 
              tick={{ fontSize: 12 }}
              interval={Math.floor(processedData.length / 10)}
            />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            <Line
              type="monotone"
              dataKey="cumulativeCompleted"
              stroke="#82ca9d"
              strokeWidth={3}
              dot={{ fill: '#82ca9d', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: '#82ca9d', strokeWidth: 2 }}
              name="Total Completed Pods"
            />
            <Line
              type="monotone"
              dataKey="completed"
              stroke="#8884d8"
              strokeWidth={2}
              dot={{ fill: '#8884d8', strokeWidth: 1, r: 3 }}
              name="Daily Completions"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Summary Statistics */}
      <div style={{ 
        marginTop: '20px', 
        padding: '15px', 
        backgroundColor: '#f8f9fa', 
        borderRadius: '5px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '15px'
      }}>
        <div>
          <strong>Total Completed:</strong> {processedData[processedData.length - 1]?.cumulativeCompleted || 0}
        </div>
        <div>
          <strong>Average Daily Rate:</strong> {
            (processedData.reduce((sum, d) => sum + d.completed, 0) / processedData.length).toFixed(1)
          }
        </div>
        <div>
          <strong>Peak Daily Output:</strong> {Math.max(...processedData.map(d => d.completed))}
        </div>
        <div>
          <strong>Days Tracked:</strong> {processedData.length}
        </div>
      </div>
    </div>
  );
};

export default TimelineChart;