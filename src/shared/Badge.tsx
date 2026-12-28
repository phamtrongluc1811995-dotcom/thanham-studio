import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  color?: string;
  variant?: 'solid' | 'soft' | 'neutral';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  color,
  variant = 'soft',
  className = '',
}) => {
  if (color) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${className}`}
        style={
          variant === 'solid'
            ? { backgroundColor: color, color: '#ffffff' }
            : { backgroundColor: `${color}18`, color }
        }
      >
        {children}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 ${className}`}
    >
      {children}
    </span>
  );
};
