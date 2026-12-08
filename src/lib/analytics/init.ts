import { useAuthStore } from "@/store/useAuth.store";
import { createAmplitudeProvider } from "./amplitude";
import { trackFirstOpen } from "./firstOpen";
import { addProvider, identify, reset } from "./index";
import { clearPendingSignupPrompt } from "./pendingSignupPrompt";

// 앱 시작 시 1회 호출. 키가 없는 환경에서는 provider가 등록되지 않아 수집하지 않는다.
export function initAnalytics(): void {
  const amplitudeApiKey = import.meta.env.VITE_PUBLIC_AMPLITUDE_API_KEY as
    | string
    | undefined;

  const signedInUser = useAuthStore.getState().user;

  if (amplitudeApiKey) {
    addProvider(
      createAmplitudeProvider(amplitudeApiKey, signedInUser?.memberId),
    );
  }

  void trackFirstOpen(Boolean(signedInUser));

  // 로그인·로그아웃 지점이 여러 곳이라 스토어를 한 곳에서 구독한다
  useAuthStore.subscribe((state, prev) => {
    const memberId = state.user?.memberId;
    if (memberId === prev.user?.memberId) return;

    if (memberId) {
      identify(memberId);
      // 가입 완료든 기존 회원 로그인이든, 보관해 둔 가입 유도 정보는 여기서 끝난다
      clearPendingSignupPrompt();
    } else {
      reset();
    }
  });
}
