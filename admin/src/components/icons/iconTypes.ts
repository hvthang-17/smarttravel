import React from 'react';

export interface IconProps {
  size?: number | string;
  color?: string;
  fill?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const defaultProps: IconProps = {
  size: 16,
  color: 'currentColor',
  strokeWidth: 2,
};
