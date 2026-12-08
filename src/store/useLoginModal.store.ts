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
}

export const useLoginModalStore = create<LoginModalState>((set, get) => ({
  isOpen: false,
  onConfirm: null,
  openLoginModal: (onConfirm, trigger) => {
    // 실제로 표시될 때만 기록한다 (이미 열린 상태의 재호출은 제외)
    if (!get().isOpen) track("signup_prompt_viewed", trigger ?? {});
    set({
      isOpen: true,
      onConfirm: onConfirm || null,
    });
  },
  closeLoginModal: () => set({ isOpen: false, onConfirm: null }),
}));
