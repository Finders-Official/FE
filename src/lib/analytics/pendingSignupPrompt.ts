import type { SignupPromptTrigger } from "@/types/analytics/events";

const STORAGE_KEY = "finders:pendingSignupPrompt";

// sign_up_completed에 함께 실을, 가입을 유도한 팝업의 위치
export type PendingSignupPrompt = Pick<
  SignupPromptTrigger,
  "trigger_section" | "trigger_element"
>;

function isPendingSignupPrompt(value: unknown): value is PendingSignupPrompt {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    ["string", "undefined"].includes(typeof record.trigger_section) &&
    ["string", "undefined"].includes(typeof record.trigger_element)
  );
}

// 팝업의 '로그인하기'부터 가입 완료까지 보관한다.
// 카카오 웹 로그인은 리다이렉트로 메모리가 비워지므로 sessionStorage를 쓴다.
// 저장 실패가 로그인 흐름을 막지 않도록 예외는 삼킨다.
export function savePendingSignupPrompt(trigger: SignupPromptTrigger): void {
  const pending: PendingSignupPrompt = {
    trigger_section: trigger.trigger_section,
    trigger_element: trigger.trigger_element,
  };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
  } catch {
    // 보관하지 못하면 가입 완료가 initial_screen으로 기록될 뿐이다
  }
}

export function consumePendingSignupPrompt(): PendingSignupPrompt | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    return isPendingSignupPrompt(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function clearPendingSignupPrompt(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // 지우지 못해도 사용자 동작에는 영향이 없다
  }
}
