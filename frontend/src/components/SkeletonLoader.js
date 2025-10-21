import React from 'react';

/**
 * Skeleton loader for card components
 * Used while data is loading
 */
export const CardSkeleton = ({ count = 1, theme = {} }) => {
  const bgColor = theme.cardBg || '#f3f4f6';
  const shimmerColor = theme.shimmer || '#e5e7eb';
  const darkBg = theme.isDark ? '#1f2937' : bgColor;
  const darkShimmer = theme.isDark ? '#374151' : shimmerColor;

  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse p-4 rounded-lg"
          style={{ background: darkBg }}
        >
          <div
            className="h-4 rounded w-3/4 mb-3"
            style={{ background: darkShimmer }}
          ></div>
          <div
            className="h-3 rounded w-1/2 mb-2"
            style={{ background: darkShimmer }}
          ></div>
          <div
            className="h-3 rounded w-2/3"
            style={{ background: darkShimmer }}
          ></div>
        </div>
      ))}
    </div>
  );
};

/**
 * Skeleton loader for table rows
 */
export const TableSkeleton = ({ rows = 5, columns = 4, theme = {} }) => {
  const bgColor = theme.cardBg || '#f3f4f6';
  const shimmerColor = theme.shimmer || '#e5e7eb';
  const darkBg = theme.isDark ? '#1f2937' : bgColor;
  const darkShimmer = theme.isDark ? '#374151' : shimmerColor;

  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className="animate-pulse p-3 rounded-lg grid gap-3"
          style={{
            background: darkBg,
            gridTemplateColumns: `repeat(${columns}, 1fr)`,
          }}
        >
          {Array.from({ length: columns }).map((_, colIdx) => (
            <div
              key={colIdx}
              className="h-4 rounded"
              style={{ background: darkShimmer }}
            ></div>
          ))}
        </div>
      ))}
    </div>
  );
};

/**
 * Skeleton loader for metric cards (dashboard)
 */
export const MetricSkeleton = ({ count = 4, theme = {} }) => {
  const bgColor = theme.cardBg || '#f3f4f6';
  const shimmerColor = theme.shimmer || '#e5e7eb';
  const darkBg = theme.isDark ? '#1f2937' : bgColor;
  const darkShimmer = theme.isDark ? '#374151' : shimmerColor;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse p-6 rounded-lg"
          style={{ background: darkBg }}
        >
          <div
            className="h-4 rounded w-2/3 mb-4"
            style={{ background: darkShimmer }}
          ></div>
          <div
            className="h-8 rounded w-1/2"
            style={{ background: darkShimmer }}
          ></div>
        </div>
      ))}
    </div>
  );
};

/**
 * Skeleton loader for list items
 */
export const ListItemSkeleton = ({ count = 3, theme = {} }) => {
  const bgColor = theme.cardBg || '#f3f4f6';
  const shimmerColor = theme.shimmer || '#e5e7eb';
  const darkBg = theme.isDark ? '#1f2937' : bgColor;
  const darkShimmer = theme.isDark ? '#374151' : shimmerColor;

  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse p-4 rounded-lg"
          style={{ background: darkBg }}
        >
          <div className="flex justify-between items-center">
            <div className="flex-1">
              <div
                className="h-4 rounded w-3/4 mb-2"
                style={{ background: darkShimmer }}
              ></div>
              <div
                className="h-3 rounded w-1/2"
                style={{ background: darkShimmer }}
              ></div>
            </div>
            <div
              className="h-8 rounded w-16 ml-4"
              style={{ background: darkShimmer }}
            ></div>
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Skeleton loader for pod cards
 */
export const PodCardSkeleton = ({ count = 5, theme = {} }) => {
  const bgColor = theme.cardBg || '#f3f4f6';
  const shimmerColor = theme.shimmer || '#e5e7eb';
  const darkBg = theme.isDark ? '#1f2937' : bgColor;
  const darkShimmer = theme.isDark ? '#374151' : shimmerColor;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-lg p-4"
          style={{ background: darkBg }}
        >
          <div
            className="h-6 rounded w-2/3 mb-4"
            style={{ background: darkShimmer }}
          ></div>
          <div
            className="h-4 rounded w-full mb-2"
            style={{ background: darkShimmer }}
          ></div>
          <div
            className="h-4 rounded w-4/5 mb-4"
            style={{ background: darkShimmer }}
          ></div>
          <div className="grid grid-cols-2 gap-2">
            <div
              className="h-9 rounded"
              style={{ background: darkShimmer }}
            ></div>
            <div
              className="h-9 rounded"
              style={{ background: darkShimmer }}
            ></div>
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Skeleton loader for chart components
 */
export const ChartSkeleton = ({ theme = {} }) => {
  const bgColor = theme.cardBg || '#f3f4f6';
  const shimmerColor = theme.shimmer || '#e5e7eb';
  const darkBg = theme.isDark ? '#1f2937' : bgColor;
  const darkShimmer = theme.isDark ? '#374151' : shimmerColor;

  return (
    <div
      className="animate-pulse p-6 rounded-lg"
      style={{ background: darkBg, height: '300px' }}
    >
      <div
        className="h-4 rounded w-1/3 mb-4"
        style={{ background: darkShimmer }}
      ></div>
      <div className="flex items-end justify-around h-48 gap-2">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded"
            style={{
              background: darkShimmer,
              width: '40px',
              height: `${Math.random() * 100 + 50}px`,
            }}
          ></div>
        ))}
      </div>
    </div>
  );
};

export default CardSkeleton;
