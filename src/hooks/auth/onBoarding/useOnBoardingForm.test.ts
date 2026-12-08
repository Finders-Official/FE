import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  clearPendingSignupPrompt,
  savePendingSignupPrompt,
} from "@/lib/analytics/pendingSignupPrompt";
import { useOnBoardingForm } from "./useOnBoardingForm";

type SignupOptions = { onSuccess: (res: unknown) => void };

const { trackMock, signup, authState } = vi.hoisted(() => ({
  trackMock: vi.fn(),
  signup: { options: null as SignupOptions | null },
  authState: { setUser: vi.fn() },
}));

vi.mock("@/lib/analytics", () => ({ track: trackMock }));
vi.mock("react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/utils/tokenStorage", () => ({
  tokenStorage: { setTokens: vi.fn() },
}));
vi.mock("@/store/useAuth.store", () => ({
  useAuthStore: (selector: (s: typeof authState) => unknown) =>
    selector(authState),
}));
vi.mock("@/hooks/member", () => ({
  useNicknameCheck: () => ({ data: undefined, isFetching: false, error: null }),
  useRequestPhoneVerification: () => ({ mutate: vi.fn(), isPending: false }),
  useConfirmPhoneVerification: () => ({ mutate: vi.fn(), isPending: false }),
  extractPhoneVerifyErrorCode: vi.fn(),
}));
vi.mock("./useSignUp", () => ({
  useSocialSignup: (options: SignupOptions) => {
    signup.options = options;
    return { mutate: vi.fn(), isPending: false };
  },
}));

const SIGNUP_RESPONSE = {
  data: {
    accessToken: "access-token",
    member: { memberId: "9000000000000000001", nickname: "파인더" },
  },
};

function completeSignup() {
  renderHook(() => useOnBoardingForm());
  act(() => signup.options?.onSuccess(SIGNUP_RESPONSE));
}

describe("useOnBoardingForm - 가입 완료", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    // 실제 앱에서는 로그인(setUser) 시 보관값이 지워진다 (initAnalytics 구독)
    authState.setUser.mockImplementation(() => clearPendingSignupPrompt());
  });

  it("최초 화면에서 바로 가입하면 initial_screen으로 기록한다", () => {
    completeSignup();

    expect(trackMock).toHaveBeenCalledExactlyOnceWith("sign_up_completed", {
      signup_source: "initial_screen",
    });
  });

  it("가입 유도 팝업을 거쳐 가입하면 그 팝업의 위치와 함께 signup_prompt로 기록한다", () => {
    savePendingSignupPrompt({
      trigger_section: "popular_shop",
      trigger_element: "content_card",
      trigger_content_id: "0QG2K3BR277D5",
    });

    completeSignup();

    expect(trackMock).toHaveBeenCalledExactlyOnceWith("sign_up_completed", {
      signup_source: "signup_prompt",
      trigger_section: "popular_shop",
      trigger_element: "content_card",
    });
  });

  it("사용자 식별(setUser) 뒤에 기록해 이벤트에 회원 ID가 붙게 한다", () => {
    completeSignup();

    expect(authState.setUser.mock.invocationCallOrder[0]).toBeLessThan(
      trackMock.mock.invocationCallOrder[0],
    );
  });
});
