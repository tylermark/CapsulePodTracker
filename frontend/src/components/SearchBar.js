import React, { useState, useEffect } from 'react';
import apiClient, { handleApiCall } from '../utils/apiClient';

const SearchBar = ({ onPodSelect }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (searchQuery.trim().length >= 2) {
        searchPods();
      } else {
        setSearchResults([]);
        setShowResults(false);
      }
    }, 300); // Debounce 300ms

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const searchPods = async () => {
    setIsSearching(true);
    try {
      const result = await handleApiCall(
        () => apiClient.get(`/api/pods/search?query=${encodeURIComponent(searchQuery)}`),
        'Searching pods'
      );

      if (result.success) {
        setSearchResults(result.data);
        setShowResults(true);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectPod = (pod) => {
    setSearchQuery('');
    setShowResults(false);
    if (onPodSelect) {
      onPodSelect(pod);
    }
  };

  const handleClickOutside = (e) => {
    if (!e.target.closest('.search-container')) {
      setShowResults(false);
    }
  };

  useEffect(() => {
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <div className="search-container" style={{ position: 'relative', width: '100%', maxWidth: '300px', minWidth: '250px' }}>
      <div style={{ position: 'relative' }}>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="🔍 Search pods..."
          style={{
            width: '100%',
            padding: '12px 40px 12px 16px',
            border: '2px solid #ddd',
            borderRadius: '8px',
            fontSize: '14px',
            outline: 'none',
            transition: 'border-color 0.2s',
          }}
          onFocus={() => searchQuery.length >= 2 && setShowResults(true)}
        />
        {isSearching && (
          <div style={{
            position: 'absolute',
            right: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: '16px'
          }}>
            ⏳
          </div>
        )}
      </div>

      {showResults && searchResults.length > 0 && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 'auto',
          minWidth: '300px',
          marginTop: '4px',
          background: 'white',
          border: '2px solid #667eea',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          maxHeight: '300px',
          overflowY: 'auto',
          zIndex: 1000
        }}>
          {searchResults.map(pod => (
            <div
              key={pod.id}
              onClick={() => handleSelectPod(pod)}
              style={{
                padding: '12px 16px',
                cursor: 'pointer',
                borderBottom: '1px solid #eee',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#f8f9fa'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
            >
              <div style={{ fontWeight: '600', color: '#333', marginBottom: '4px' }}>
                {pod.id}
              </div>
              {pod.modalId && (
                <div style={{ fontSize: '12px', color: '#666' }}>
                  Modal: {pod.modalId}
                </div>
              )}
              <div style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>
                Station {pod.currentStation} • Line {pod.line}
              </div>
            </div>
          ))}
        </div>
      )}

      {showResults && searchQuery.length >= 2 && searchResults.length === 0 && !isSearching && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 'auto',
          minWidth: '300px',
          marginTop: '4px',
          background: 'white',
          border: '2px solid #ddd',
          borderRadius: '8px',
          padding: '16px',
          textAlign: 'center',
          color: '#999',
          fontSize: '14px',
          zIndex: 1000
        }}>
          No pods found matching "{searchQuery}"
        </div>
      )}
    </div>
  );
};

export default SearchBar;
