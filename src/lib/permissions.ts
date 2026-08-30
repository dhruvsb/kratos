// The one place that asks iOS for a permission and reports the answer.
//
// Why it exists: iOS shows a system permission alert exactly ONCE per install,
// the first time the app asks while the status is still "undetermined". After
// that, `request…` resolves instantly with the remembered answer and nothing is
// shown. Kratos asks only when the user invokes the protected feature. It never
// puts an app-authored permission explanation or choice in front of the native
// prompt (App Review Guideline 5.1.1(iv)). A denied state is handled inline by
// the feature screen, which offers an explicit route to iOS Settings.
//
// Both permission surfaces Kratos ships (microphone for voice logging, Apple
// Health for the gap-fill sync) go through here so the flow, and the copy, match.
import { AudioModule } from 'expo-audio';
import { Linking, Platform } from 'react-native';
import {
  healthAuthorizationRequestStatus,
  isHealthAvailable,
  requestStrengthPermission,
} from './healthkit';

export type PermissionState = 'granted' | 'undetermined' | 'denied';

/** Current mic status without prompting — `undetermined` is the one state in
 *  which iOS will still show its native alert. */
export async function micPermissionState(): Promise<PermissionState> {
  const p = await AudioModule.getRecordingPermissionsAsync();
  if (p.granted) return 'granted';
  return p.canAskAgain ? 'undetermined' : 'denied';
}

/**
 * Request microphone access directly when iOS can still ask. This function
 * deliberately has no pre-prompt or follow-up alert; the recorder owns its
 * denied-state UI, and the native prompt owns the permission decision.
 * @returns whether recording is allowed right now.
 */
export async function ensureMicPermission(): Promise<boolean> {
  const state = await micPermissionState();
  if (state === 'granted') return true;
  if (state === 'undetermined') {
    // The native "…would like to access the microphone" alert fires immediately.
    const res = await AudioModule.requestRecordingPermissionsAsync();
    return res.granted;
  }
  return false;
}

/**
 * Make sure the Apple Health permission sheet has been offered.
 *
 * HealthKit is deliberately opaque: iOS never tells an app whether *read* access
 * was granted, only whether it would still present the sheet
 * (`shouldRequest`). So this presents it when it can, and reports back which of
 * the two happened so callers can word their result honestly.
 *
 * @returns 'asked'        — the Health sheet was just presented
 *          'already-asked'— iOS won't show it again (answered on an earlier run)
 *          'unavailable'  — not an iOS device with a Health store
 */
export async function ensureHealthPermission(): Promise<'asked' | 'already-asked' | 'unavailable'> {
  if (!isHealthAvailable()) return 'unavailable';
  const status = await healthAuthorizationRequestStatus();
  if (status === 'should-request') {
    await requestStrengthPermission();
    return 'asked';
  }
  return 'already-asked';
}

/** Open the Health app so the user can change Kratos' data access by hand
 *  (Health › Sharing › Apps). iOS has no deep link straight to that pane, so we
 *  land on Health and say where to go; falls back to iOS Settings. */
export async function openHealthAccessSettings(): Promise<void> {
  if (Platform.OS !== 'ios') return;
  const url = 'x-apple-health://';
  if (await Linking.canOpenURL(url).catch(() => false)) {
    await Linking.openURL(url).catch(() => Linking.openSettings());
    return;
  }
  await Linking.openSettings();
}
