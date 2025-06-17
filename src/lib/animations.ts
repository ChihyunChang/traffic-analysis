// Animation styles using CSS-in-JS

// Predefined animation styles
export const animations = {
  fadeIn: {
    '@keyframes fadeIn': {
      from: {
        opacity: 0,
        transform: 'translateY(-4px)',
      },
      to: {
        opacity: 1,
        transform: 'translateY(0)',
      },
    },
    animation: 'fadeIn 0.3s ease-in',
  },
  progressPulse: {
    '@keyframes progressPulse': {
      '0%': {
        opacity: 1,
        transform: 'scaleY(1)',
      },
      '50%': {
        opacity: 0.85,
        transform: 'scaleY(1.02)',
      },
      '100%': {
        opacity: 1,
        transform: 'scaleY(1)',
      },
    },
    animation: 'progressPulse 2s ease-in-out infinite',
  },
  progressGlow: {
    '@keyframes progressGlow': {
      '0%': {
        boxShadow: '0 0 4px rgba(34, 139, 230, 0.3)',
      },
      '50%': {
        boxShadow: '0 0 12px rgba(34, 139, 230, 0.6)',
      },
      '100%': {
        boxShadow: '0 0 4px rgba(34, 139, 230, 0.3)',
      },
    },
    animation: 'progressGlow 2s ease-in-out infinite',
  },
  slideInUp: {
    '@keyframes slideInUp': {
      from: {
        opacity: 0,
        transform: 'translateY(8px)',
      },
      to: {
        opacity: 1,
        transform: 'translateY(0)',
      },
    },
    animation: 'slideInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
  },
  smoothScale: {
    '@keyframes smoothScale': {
      '0%': {
        transform: 'scale(1)',
      },
      '50%': {
        transform: 'scale(1.02)',
      },
      '100%': {
        transform: 'scale(1)',
      },
    },
    animation: 'smoothScale 3s ease-in-out infinite',
  },
  pulse: {
    '@keyframes pulse': {
      '0%, 100%': {
        opacity: 1,
      },
      '50%': {
        opacity: 0.5,
      },
    },
    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
  },
  spin: {
    '@keyframes spin': {
      from: {
        transform: 'rotate(0deg)',
      },
      to: {
        transform: 'rotate(360deg)',
      },
    },
    animation: 'spin 2s linear infinite',
  },
} as const;