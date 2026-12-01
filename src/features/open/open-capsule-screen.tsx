import { useLocalSearchParams } from 'expo-router';

import { OpenCapsuleView } from './open-capsule-view';
import { useOpenCapsule } from './use-open-capsule';

/** F8: màn Mở hộp. Nối `OpenCapsuleView` (trình bày thuần) với dữ liệu thật qua `useOpenCapsule`. */
export function OpenCapsuleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const open = useOpenCapsule(id ?? '');
  return (
    <OpenCapsuleView
      status={open.status}
      capsule={open.capsule}
      continueState={open.continueState}
      onBack={open.onBack}
      onContinue={open.onContinue}
    />
  );
}
