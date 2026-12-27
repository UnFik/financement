import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

interface AnnouncementOptions {
  readonly saysFirst?: boolean;
  readonly interrupts?: boolean;
}

export function useAnnouncement(
  text: string | undefined,
  { saysFirst = false, interrupts = false }: AnnouncementOptions = {},
): void {
  const last = useRef(saysFirst ? undefined : text);

  useEffect(() => {
    if (text === last.current) return;
    last.current = text;
    if (text && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: !interrupts });
    }
  }, [text, interrupts]);
}
