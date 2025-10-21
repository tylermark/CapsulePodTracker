import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

// Color transition class for smooth theme switching
const THEME_TRANSITION_CLASS = 'theme-transition';

// Add CSS transitions to document
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    /* Smooth theme transitions */
    .theme-transition,
    .theme-transition *,
    .theme-transition *:before,
    .theme-transition *:after {
      transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease !important;
    }

    /* Prevent transition flicker */
    body.theme-transition {
      transition: background-color 0.3s ease;
    }
  `;
  document.head.appendChild(style);
}

export const themes = {
  // Default Purple/Indigo Theme
  light: {
    name: 'light',
    variant: 'default',
    // Sidebar
    sidebarBg: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
    sidebarText: '#64748b',
    sidebarTextActive: '#6366f1',
    sidebarBgActive: 'rgba(99, 102, 241, 0.1)',
    sidebarBorder: '#e2e8f0',
    sidebarBorderActive: '#6366f1',
    sidebarShadow: '4px 0 12px rgba(0,0,0,0.05)',

    // Main content
    mainBg: '#f8fafc',
    contentBg: '#ffffff',
    contentShadow: '0 1px 3px rgba(0,0,0,0.1)',

    // Text - Primary colors
    textPrimary: '#1e293b',
    textSecondary: '#64748b',
    textTertiary: '#94a3b8',

    // Text - Status colors (for text elements)
    textSuccess: '#059669',
    textWarning: '#d97706',
    textDanger: '#dc2626',
    textInfo: '#0284c7',

    // Borders
    border: '#e2e8f0',
    borderLight: '#f1f5f9',

    // Cards
    cardBg: '#ffffff',
    cardBgHover: '#f8fafc',

    // Accents
    primary: '#6366f1',
    primaryHover: '#4f46e5',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    info: '#3b82f6'
  },
  dark: {
    name: 'dark',
    variant: 'default',
    // Sidebar
    sidebarBg: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
    sidebarText: '#cbd5e1',
    sidebarTextActive: '#818cf8',
    sidebarBgActive: 'rgba(99, 102, 241, 0.15)',
    sidebarBorder: 'rgba(148, 163, 184, 0.1)',
    sidebarBorderActive: '#818cf8',
    sidebarShadow: '4px 0 12px rgba(0,0,0,0.3)',

    // Main content
    mainBg: '#0f172a',
    contentBg: '#1e293b',
    contentShadow: '0 1px 3px rgba(0,0,0,0.3)',

    // Text - Primary colors
    textPrimary: '#f1f5f9',
    textSecondary: '#cbd5e1',
    textTertiary: '#94a3b8',

    // Text - Status colors (for text elements)
    textSuccess: '#6ee7b7',
    textWarning: '#fcd34d',
    textDanger: '#fca5a5',
    textInfo: '#7dd3fc',

    // Borders
    border: '#334155',
    borderLight: '#1e293b',

    // Cards
    cardBg: '#1e293b',
    cardBgHover: '#334155',

    // Accents
    primary: '#818cf8',
    primaryHover: '#6366f1',
    success: '#34d399',
    warning: '#fbbf24',
    danger: '#f87171',
    info: '#60a5fa'
  },

  // Blue Theme Variant (Light)
  'light-blue': {
    name: 'light',
    variant: 'blue',
    sidebarBg: 'linear-gradient(180deg, #ffffff 0%, #f0f9ff 100%)',
    sidebarText: '#0369a1',
    sidebarTextActive: '#0284c7',
    sidebarBgActive: 'rgba(2, 132, 199, 0.1)',
    sidebarBorder: '#bae6fd',
    sidebarBorderActive: '#0284c7',
    sidebarShadow: '4px 0 12px rgba(0,0,0,0.05)',

    mainBg: '#f0f9ff',
    contentBg: '#ffffff',
    contentShadow: '0 1px 3px rgba(0,0,0,0.1)',

    textPrimary: '#0c2d6b',
    textSecondary: '#0369a1',
    textTertiary: '#0ea5e9',
    textSuccess: '#059669',
    textWarning: '#d97706',
    textDanger: '#dc2626',
    textInfo: '#0284c7',

    border: '#bae6fd',
    borderLight: '#e0f2fe',
    cardBg: '#ffffff',
    cardBgHover: '#f0f9ff',

    primary: '#0284c7',
    primaryHover: '#0369a1',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    info: '#3b82f6'
  },

  // Blue Theme Variant (Dark)
  'dark-blue': {
    name: 'dark',
    variant: 'blue',
    sidebarBg: 'linear-gradient(180deg, #0c2d6b 0%, #051e3e 100%)',
    sidebarText: '#bae6fd',
    sidebarTextActive: '#7dd3fc',
    sidebarBgActive: 'rgba(2, 132, 199, 0.15)',
    sidebarBorder: 'rgba(2, 132, 199, 0.1)',
    sidebarBorderActive: '#7dd3fc',
    sidebarShadow: '4px 0 12px rgba(0,0,0,0.3)',

    mainBg: '#051e3e',
    contentBg: '#0c2d6b',
    contentShadow: '0 1px 3px rgba(0,0,0,0.3)',

    textPrimary: '#e0f2fe',
    textSecondary: '#bae6fd',
    textTertiary: '#7dd3fc',
    textSuccess: '#6ee7b7',
    textWarning: '#fcd34d',
    textDanger: '#fca5a5',
    textInfo: '#7dd3fc',

    border: '#0284c7',
    borderLight: '#0c2d6b',
    cardBg: '#0c2d6b',
    cardBgHover: '#1e3a5f',

    primary: '#7dd3fc',
    primaryHover: '#0284c7',
    success: '#34d399',
    warning: '#fbbf24',
    danger: '#f87171',
    info: '#60a5fa'
  },

  // Green Theme Variant (Light)
  'light-green': {
    name: 'light',
    variant: 'green',
    sidebarBg: 'linear-gradient(180deg, #ffffff 0%, #f0fdf4 100%)',
    sidebarText: '#15803d',
    sidebarTextActive: '#22c55e',
    sidebarBgActive: 'rgba(34, 197, 94, 0.1)',
    sidebarBorder: '#bbf7d0',
    sidebarBorderActive: '#22c55e',
    sidebarShadow: '4px 0 12px rgba(0,0,0,0.05)',

    mainBg: '#f0fdf4',
    contentBg: '#ffffff',
    contentShadow: '0 1px 3px rgba(0,0,0,0.1)',

    textPrimary: '#15803d',
    textSecondary: '#22c55e',
    textTertiary: '#4ade80',
    textSuccess: '#059669',
    textWarning: '#d97706',
    textDanger: '#dc2626',
    textInfo: '#0284c7',

    border: '#bbf7d0',
    borderLight: '#dcfce7',
    cardBg: '#ffffff',
    cardBgHover: '#f0fdf4',

    primary: '#22c55e',
    primaryHover: '#16a34a',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    info: '#3b82f6'
  },

  // Green Theme Variant (Dark)
  'dark-green': {
    name: 'dark',
    variant: 'green',
    sidebarBg: 'linear-gradient(180deg, #15803d 0%, #0a3d1f 100%)',
    sidebarText: '#86efac',
    sidebarTextActive: '#22ff00',
    sidebarBgActive: 'rgba(34, 197, 94, 0.15)',
    sidebarBorder: 'rgba(34, 197, 94, 0.1)',
    sidebarBorderActive: '#22ff00',
    sidebarShadow: '4px 0 12px rgba(0,0,0,0.3)',

    mainBg: '#0a3d1f',
    contentBg: '#15803d',
    contentShadow: '0 1px 3px rgba(0,0,0,0.3)',

    textPrimary: '#f0fdf4',
    textSecondary: '#86efac',
    textTertiary: '#4ade80',
    textSuccess: '#6ee7b7',
    textWarning: '#fcd34d',
    textDanger: '#fca5a5',
    textInfo: '#7dd3fc',

    border: '#22c55e',
    borderLight: '#15803d',
    cardBg: '#15803d',
    cardBgHover: '#22c55e',

    primary: '#86efac',
    primaryHover: '#22c55e',
    success: '#34d399',
    warning: '#fbbf24',
    danger: '#f87171',
    info: '#60a5fa'
  }
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    // Load theme from localStorage or default to light
    const savedTheme = localStorage.getItem('podTrackerTheme');
    return (savedTheme && themes[savedTheme]) ? savedTheme : 'light';
  });

  const [variant, setVariant] = useState(() => {
    // Load variant from localStorage or default to default
    const savedVariant = localStorage.getItem('podTrackerVariant');
    return savedVariant || 'default';
  });

  // Apply CSS transitions when theme changes
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.add(THEME_TRANSITION_CLASS);
      const timeout = setTimeout(() => {
        document.documentElement.classList.remove(THEME_TRANSITION_CLASS);
      }, 300);
      return () => clearTimeout(timeout);
    }
  }, [theme, variant]);

  useEffect(() => {
    // Save theme to localStorage whenever it changes
    localStorage.setItem('podTrackerTheme', theme);
  }, [theme]);

  useEffect(() => {
    // Save variant to localStorage whenever it changes
    localStorage.setItem('podTrackerVariant', variant);
  }, [variant]);

  const toggleTheme = () => {
    setTheme(prev => {
      // Get current variant
      const currentKey = `${prev.split('-')[0]}-${variant}`;
      const currentTheme = themes[currentKey] || themes[prev];
      const nextMode = currentTheme.name === 'light' ? 'dark' : 'light';
      return `${nextMode}${variant !== 'default' ? '-' + variant : ''}`;
    });
  };

  const setThemeVariant = (newVariant) => {
    const currentMode = themes[theme].name;
    const newThemeKey = `${currentMode}${newVariant !== 'default' ? '-' + newVariant : ''}`;
    if (themes[newThemeKey]) {
      setTheme(newThemeKey);
      setVariant(newVariant);
    }
  };

  const currentTheme = themes[theme];

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        colors: currentTheme,
        variant,
        setThemeVariant,
        availableVariants: ['default', 'blue', 'green']
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
