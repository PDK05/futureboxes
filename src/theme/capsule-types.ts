import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

import type { CapsuleType } from '@/domain/capsule';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export const capsuleTypeMeta: Record<
  CapsuleType,
  { label: string; icon: IconName; reflection: 'yesno' | 'stars' | 'none' }
> = {
  emotion: { label: 'Cảm xúc', icon: 'heart-outline', reflection: 'yesno' },
  goal: { label: 'Mục tiêu', icon: 'flag-outline', reflection: 'yesno' },
  memory: { label: 'Kỷ niệm', icon: 'camera-outline', reflection: 'none' },
  decision: { label: 'Quyết định', icon: 'compass-outline', reflection: 'stars' },
};
