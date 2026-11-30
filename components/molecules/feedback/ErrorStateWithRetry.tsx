'use client';

import { ErrorState } from '@/components/atoms/feedback';

export interface ErrorStateWithRetryProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorStateWithRetry({
  title = 'Error',
  message,
  onRetry,
  retryLabel = 'Retry',
}: ErrorStateWithRetryProps) {
  return (
    <ErrorState
      title={title}
      message={message}
      onRetry={onRetry}
      retryLabel={retryLabel}
    />
  );
}

export default ErrorStateWithRetry;