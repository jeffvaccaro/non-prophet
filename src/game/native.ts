import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { StatusBar, Style } from '@capacitor/status-bar';

const OFFLINE_NOTIF_ID = 7001;
const NOTIF_ASKED_KEY = 'non-prophet-notif-asked';
const NOTIF_PREF_KEY = 'non-prophet-notif-pref';

let initialized = false;
let lastTapHaptic = 0;

export function isNative(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getNotifEnabled(): boolean {
  try {
    return localStorage.getItem(NOTIF_PREF_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setNotifEnabled(on: boolean) {
  try {
    localStorage.setItem(NOTIF_PREF_KEY, on ? '1' : '0');
  } catch {
    // ignore
  }
  if (!on) void native.clearOfflineReminder();
}

export const native = {
  /** Initialize dark status bar and native background/foreground lifecycle hooks (safe no-op on web). */
  init(hooks: { onBackground: () => { churchName: string; capHours: number; active: boolean }; onForeground: () => void }) {
    if (initialized || !isNative()) return;
    initialized = true;

    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    if (Capacitor.getPlatform() === 'android') {
      void StatusBar.setBackgroundColor({ color: '#14110f' }).catch(() => {});
    }

    void App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        const info = hooks.onBackground();
        if (info.active) void this.scheduleOfflineReminder(info.churchName, info.capHours);
      } else {
        void this.clearOfflineReminder();
        hooks.onForeground();
      }
    });
  },

  /** Politely ask for local notification permission once (call on a natural milestone like Chapter 2+). */
  async requestNotificationsOnce() {
    if (!isNative()) return;
    try {
      if (localStorage.getItem(NOTIF_ASKED_KEY) === '1') return;
      localStorage.setItem(NOTIF_ASKED_KEY, '1');
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'prompt') {
        await LocalNotifications.requestPermissions();
      }
    } catch {
      // ignore if user declines or unsupported
    }
  },

  async scheduleOfflineReminder(churchName: string, capHours: number) {
    if (!isNative() || !getNotifEnabled()) return;
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') return;
      await LocalNotifications.cancel({ notifications: [{ id: OFFLINE_NOTIF_ID }] }).catch(() => {});
      // Only ping when the offline vault is 100% FULL (8h default, 12h with Prism Halo) — never nag early!
      const delayHours = Math.max(4, Math.round(capHours));
      const at = new Date(Date.now() + delayHours * 3600 * 1000);
      await LocalNotifications.schedule({
        notifications: [
          {
            id: OFFLINE_NOTIF_ID,
            title: `${churchName || 'Your Sanctuary'} — Vault is 100% full!`,
            body: `Your ${delayHours}h offline collection is maxed out — tap to collect (or Press Your Luck for 2×) + grab your free Welcome-Back Soul Boom!`,
            schedule: { at },
          },
        ],
      });
    } catch {
      // ignore scheduling errors
    }
  },

  async clearOfflineReminder() {
    if (!isNative()) return;
    try {
      await LocalNotifications.cancel({ notifications: [{ id: OFFLINE_NOTIF_ID }] });
    } catch {
      // ignore
    }
  },

  /** Light haptic tick for Preach / Whisper taps (throttled so fast tapping feels crisp). */
  tap() {
    if (!isNative()) return;
    const now = performance.now();
    if (now - lastTapHaptic < 55) return;
    lastTapHaptic = now;
    void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
  },

  /** Medium impact for purchases & Exodus Strikes. */
  strike() {
    if (!isNative()) return;
    void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
  },

  /** Heavy impact for Soul Booms, Dove/Drone catches, and Prayer Orb intercepts. */
  boom() {
    if (!isNative()) return;
    void Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
  },

  /** Celebration feedback for venue upgrades, chapter unlocks, and hit sermons. */
  success() {
    if (!isNative()) return;
    void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
  },

  /** Warning vibration for Hot Mic, Scandals, and Danger countdowns. */
  warning() {
    if (!isNative()) return;
    void Haptics.notification({ type: NotificationType.Warning }).catch(() => {});
  },
};
