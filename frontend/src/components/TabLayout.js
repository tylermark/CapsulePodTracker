import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

/**
 * Standardized layout component for all tabs in the application
 * Provides consistent header, actions, filters, and footer sections
 *
 * Usage:
 * <TabLayout
 *   icon={<IconComponent size={28} />}
 *   title="Tab Title"
 *   description="Tab description text"
 *   actions={<button>Action</button>}
 *   filters={<FilterComponent />}
 *   footer={<FooterContent />}
 * >
 *   Main content
 * </TabLayout>
 */
export const TabLayout = ({
  icon,
  title,
  description,
  actions,
  filters,
  children,
  footer
}) => {
  const { colors } = useTheme();

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header Section */}
      <div
        style={{
          marginBottom: '30px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '20px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ flex: 1, minWidth: '300px' }}>
          <h2
            style={{
              margin: '0 0 8px 0',
              fontSize: '28px',
              fontWeight: '700',
              color: colors.textPrimary,
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}
          >
            {icon && <span>{icon}</span>}
            {title}
          </h2>
          {description && (
            <p
              style={{
                margin: 0,
                fontSize: '14px',
                color: colors.textSecondary
              }}
            >
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div
            style={{
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap'
            }}
          >
            {actions}
          </div>
        )}
      </div>

      {/* Filters/Controls Section */}
      {filters && (
        <div
          style={{
            marginBottom: '24px',
            padding: '16px',
            background: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px'
          }}
        >
          {filters}
        </div>
      )}

      {/* Main Content */}
      <div style={{ marginBottom: '30px' }}>
        {children}
      </div>

      {/* Footer Section */}
      {footer && (
        <div
          style={{
            marginTop: '30px',
            padding: '20px',
            background: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px'
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );
};

export default TabLayout;
