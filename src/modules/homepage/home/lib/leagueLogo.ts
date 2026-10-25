import { Platform } from 'react-native';

// Android 11 native QA: disk-backed logo requests stalled at a second size.
// Keep session caching for all Home league logos; iOS retains the original policy.
export const LEAGUE_LOGO_CACHE_POLICY = Platform.OS === 'android' ? 'memory' : 'memory-disk';
