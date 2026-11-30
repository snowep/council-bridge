import { Skeleton, Box } from '@mui/material';

export interface LoadingSkeletonProps {
  variant?: 'text' | 'rectangular' | 'circular';
  width?: string | number;
  height?: string | number;
  rows?: number;
  spacing?: number;
  sx?: Record<string, any>;
}

export function LoadingSkeleton({
  variant = 'text',
  width = '100%',
  height,
  rows = 1,
  spacing = 1,
  sx,
}: LoadingSkeletonProps) {
  if (rows <= 1) {
    return <Skeleton variant={variant} width={width} height={height} sx={sx} />;
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: spacing, ...sx }}>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton
          key={i}
          variant={variant}
          width={i === rows - 1 && variant === 'text' ? '60%' : width}
          height={height}
        />
      ))}
    </Box>
  );
}

export default LoadingSkeleton;