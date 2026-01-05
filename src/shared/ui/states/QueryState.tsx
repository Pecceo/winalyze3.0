import React, { ReactNode } from 'react';

import { AppEmptyState } from './EmptyState';
import { AppErrorState } from './ErrorState';

export type EmptyStateConfig = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  accessibilityLabel?: string;
  testID?: string;
};

export type ErrorStateConfig = {
  title?: string;
  subtitle?: string;
  onRetry?: () => void;
  retryLabel?: string;
  retryTestID?: string;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  debugMessage?: string;
  accessibilityLabel?: string;
  testID?: string;
};

export interface QueryStateProps {
  isLoading: boolean;
  error: unknown | null;
  isEmpty: boolean;
  children: ReactNode;
  empty?: EmptyStateConfig;
  getErrorConfig?: (error: unknown) => ErrorStateConfig;
  renderLoading?: () => ReactNode;
  renderEmpty?: () => ReactNode;
  renderError?: (error: unknown) => ReactNode;
}

const DEFAULT_EMPTY_TITLE = 'Nessun contenuto';
const DEFAULT_EMPTY_SUBTITLE = 'Non ci sono dati da mostrare.';

export function QueryState({
  isLoading,
  error,
  isEmpty,
  children,
  empty,
  getErrorConfig,
  renderLoading,
  renderEmpty,
  renderError,
}: QueryStateProps) {
  if (isLoading) {
    return <>{renderLoading ? renderLoading() : null}</>;
  }

  if (error) {
    if (renderError) {
      return <>{renderError(error)}</>;
    }
    const config = getErrorConfig ? getErrorConfig(error) : {};
    return (
      <AppErrorState
        title={config.title}
        subtitle={config.subtitle}
        onRetry={config.onRetry}
        retryLabel={config.retryLabel}
        retryTestID={config.retryTestID}
        secondaryActionLabel={config.secondaryActionLabel}
        onSecondaryAction={config.onSecondaryAction}
        debugMessage={config.debugMessage}
        accessibilityLabel={config.accessibilityLabel}
        testID={config.testID}
      />
    );
  }

  if (isEmpty) {
    if (renderEmpty) {
      return <>{renderEmpty()}</>;
    }
    const title = empty?.title ?? DEFAULT_EMPTY_TITLE;
    const subtitle = empty?.subtitle ?? DEFAULT_EMPTY_SUBTITLE;
    return (
      <AppEmptyState
        title={title}
        subtitle={subtitle}
        actionLabel={empty?.actionLabel}
        onAction={empty?.onAction}
        secondaryActionLabel={empty?.secondaryActionLabel}
        onSecondaryAction={empty?.onSecondaryAction}
        accessibilityLabel={empty?.accessibilityLabel}
        testID={empty?.testID}
      />
    );
  }

  return <>{children}</>;
}
