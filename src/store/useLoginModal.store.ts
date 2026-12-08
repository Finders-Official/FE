import { create } from "zustand";
import { track } from "@/lib/analytics";
import type { SignupPromptTrigger } from "@/types/analytics/events";

interface LoginModalState {
  isOpen: boolean;
  openLoginModal: (
    onConfirm?: () => void,
    trigger?: SignupPromptTrigger,
  ) => void;
  closeLoginModal: () => void;
  onConfirm: (() => void) | null;
  // 열려 있는 모달을 띄운 위치 (없으면 null)
  trigger: SignupPromptTrigger | null;
}

export const useLoginModalStore = create<LoginModalState>((set, get) => ({
  isOpen: false,
  onConfirm: null,
  trigger: null,
  openLoginModal: (onConfirm, trigger) => {
    // 어디서 눌렀는지(trigger)가 있을 때만 기록한다. 주소로 직접 들어와 뜨는 경우는 제외.
    // 이미 열린 상태의 재호출도 실제 표시가 아니므로 제외.
    if (trigger && !get().isOpen) track("signup_prompt_viewed", trigger);
    set({
      isOpen: true,
      onConfirm: onConfirm || null,
      trigger: trigger ?? null,
    });
  },
  closeLoginModal: () => set({ isOpen: false, onConfirm: null, trigger: null }),
}));
