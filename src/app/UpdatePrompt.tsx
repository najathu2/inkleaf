import { useEffect, useRef } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useToasts } from './toastStore';

/**
 * Keeps the installed app up to date without reloading in the middle of something.
 * - A new version found before the person has tapped or typed anything (since opening or coming back) is applied at once.
 * - Otherwise it asks ("A new version is ready"), and also applies itself quietly the next time the app goes into the
 *   background with no sheet open, so the next visit is already up to date.
 */
export function UpdatePrompt() {
  const touched = useRef(false);
  const waiting = useRef(false);
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const check = () => reg.update().catch(() => {});
      setInterval(check, 60 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          touched.current = false;
          check();
        }
      });
    },
  });

  useEffect(() => {
    const mark = () => { touched.current = true; };
    const onHide = () => {
      if (document.visibilityState === 'hidden' && waiting.current && !document.querySelector('dialog[open]')) updateServiceWorker(true);
    };
    window.addEventListener('pointerdown', mark, { passive: true });
    window.addEventListener('keydown', mark);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pointerdown', mark);
      window.removeEventListener('keydown', mark);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [updateServiceWorker]);

  useEffect(() => {
    if (!needRefresh) return;
    waiting.current = true;
    if (!touched.current) {
      updateServiceWorker(true);
      return;
    }
    useToasts.getState().show({ message: 'A new version is ready.', action: { label: 'Refresh', run: () => updateServiceWorker(true) } }, 60_000);
  }, [needRefresh, updateServiceWorker]);
  return null;
}
