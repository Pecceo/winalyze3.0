import { ha } from '../i18n/register';

export const SECURITY_COPY = new Proxy(
  {} as Record<
    | 'currentPassword'
    | 'reauthFailed'
    | 'reauthRequired'
    | 'reauthUnavailable'
    | 'reauthCleanupFailed'
    | 'reauthIdentityMismatch'
    | 'emailChangeUnknown'
    | 'securityUnavailable'
    | 'logoutAll'
    | 'logoutAllHint'
    | 'logoutAllConfirm'
    | 'dirtyTitle'
    | 'dirtyMessage'
    | 'keepEditing'
    | 'discard'
    | 'correction'
    | 'copySupport'
    | 'copied'
    | 'supportHint'
    | 'pendingEmail'
    | 'revokedWarning'
    | 'deletedTitle'
    | 'deletedBody'
    | 'emailNotSent'
    | 'deletionPending'
    | 'deletionUnknown'
    | 'cleanupRetry'
    | 'legalShowCopy'
    | 'legalOffline'
    | 'legalUnverified'
    | 'countryLegacy'
    | 'profileIntro'
    | 'settingsShort'
    | 'deleteShort'
    | 'correctionSubject'
    | 'passwordChangeUnknown'
    | 'deletionArchiveTitle'
    | 'deletionArchiveWarning'
    | 'deletionArchive'
    | 'deletionHistory',
    string
  >,
  { get: (_, key: string) => ha(`hardening.${key}`) },
);
