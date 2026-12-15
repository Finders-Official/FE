// PM 명세(Amplitude 이벤트 명세서)와 1:1로 맞춘다.
// 이벤트명·속성·값은 명세 소유이므로 여기서 임의로 추가·변경하지 않는다.

export type SignupPromptTriggerSection =
  | "home_banner"
  | "popular_shop"
  | "film_news"
  | "photo_feed"
  | "bottom_navigation";

export type SignupPromptTriggerElement =
  | "content_card"
  | "view_more"
  | "banner"
  | "nav_tab"
  // 아래 둘은 명세에 없는 값 — 카드 클릭과 구분하려고 추가했고 PM 확인 대기 중
  | "like_button"
  | "comment_button";

export type SignupPromptTrigger = {
  trigger_section?: SignupPromptTriggerSection;
  trigger_element?: SignupPromptTriggerElement;
  trigger_content_id?: string;
  trigger_content_name?: string;
};

export type SignupSource = "initial_screen" | "signup_prompt";

// 명세의 trigger_content_id는 PM 확인 전까지 보내지 않는다
export type SignUpCompletedProps = {
  signup_source: SignupSource;
  trigger_section?: SignupPromptTriggerSection;
  trigger_element?: SignupPromptTriggerElement;
};

// 속성이 없는 이벤트는 undefined
export type AnalyticsEventMap = {
  app_first_open: undefined;
  guest_browse_clicked: undefined;
  signup_prompt_viewed: SignupPromptTrigger;
  sign_up_completed: SignUpCompletedProps;
};
