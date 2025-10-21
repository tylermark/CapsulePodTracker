import React from 'react';
import moment from 'moment';

const ScheduleMatrix = ({ data, onCellClick, selectedDate }) => {
  if (!data || !data.matrix || !data.dates) {
    return <div className="loading">Loading schedule matrix...</div>;
  }

  const { matrix, dates } = data;

  const formatDate = (dateStr) => {
    return moment(dateStr).format('MM/DD');
  };

  const getDayOfWeek = (dateStr) => {
    return moment(dateStr).format('ddd');
  };

  const getCellClass = (status) => {
    switch (status) {
      case 'Complete':
        return 'pod-cell complete';
      case 'In Progress':
        return 'pod-cell in-progress';
      default:
        return 'pod-cell empty';
    }
  };

  const isSelectedCell = (date, line, station) => {
    return selectedDate && 
           selectedDate.date === date && 
           selectedDate.line === line && 
           selectedDate.station === station;
  };

  return (
    <div>
      <div className="matrix-header">
        <h2>Production Schedule Matrix</h2>
        <div className="legend">
          <div className="legend-item">
            <div className="legend-color empty"></div>
            <span>Empty</span>
          </div>
          <div className="legend-item">
            <div className="legend-color in-progress"></div>
            <span>In Progress</span>
          </div>
          <div className="legend-item">
            <div className="legend-color complete"></div>
            <span>Complete</span>
          </div>
        </div>
      </div>
      
      <div className="matrix-scroll">
        <table className="matrix-table">
          <thead>
            <tr>
              <th className="row-header sticky">Line/Station</th>
              {dates.map(date => (
                <th key={date}>
                  <div>{formatDate(date)}</div>
                  <div style={{ fontSize: '10px', opacity: 0.7 }}>
                    {getDayOfWeek(date)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map(row => (
              <tr key={`${row.line}-${row.station}`}>
                <td className="row-header">
                  Line {row.line} - Station {row.station}
                </td>
                {dates.map(date => {
                  const cellData = row.dates[date];
                  const isSelected = isSelectedCell(date, row.line, row.station);
                  
                  return (
                    <td
                      key={date}
                      className={`${getCellClass(cellData.status)} ${isSelected ? 'selected' : ''}`}
                      onClick={() => onCellClick(date, row.line, row.station)}
                      style={{
                        backgroundColor: isSelected ? '#e3f2fd' : undefined,
                        border: isSelected ? '2px solid #2196f3' : undefined
                      }}
                    >
                      {cellData.podId ? (
                        <div>
                          <div className="pod-id">{cellData.podId}</div>
                          <div className="pod-status">{cellData.status}</div>
                        </div>
                      ) : (
                        <div className="pod-status">Empty</div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ScheduleMatrix;