import { markOnboardingCompleted } from '@/data/settings-repository';
import { finishOnboarding } from '@/features/onboarding/launch-gate';
import { OnboardingView } from '@/features/onboarding/onboarding-view';
import { useOnboarding } from '@/features/onboarding/onboarding-state';

/**
 * F13: Bỏ qua và Bắt đầu cùng lưu cờ rồi vào Chính. `markDone` mở lớp bảo vệ route trong `_layout`,
 * giới thiệu bị gỡ khỏi lịch sử nên không quay lại được bằng nút Back (AC 13.4).
 */
export default function OnboardingRoute() {
  const { markDone } = useOnboarding();
  const finish = () => finishOnboarding(markOnboardingCompleted, markDone);
  return <OnboardingView onFinish={finish} onSkip={finish} />;
}
