import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { TermsPage } from "./TermsPage";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <TermsPage />
    </MemoryRouter>,
  );
}

// jsdom에는 scrollIntoView가 없다
const scrollIntoView = vi.fn();

beforeEach(() => {
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
});

describe("TermsPage", () => {
  it("개인정보처리방침을 별도 항목으로 보여준다", () => {
    const { container } = renderAt("/auth/terms#privacy-policy");

    expect(screen.getByText("개인정보처리방침")).toBeInTheDocument();
    expect(container.querySelector("#privacy-policy")).not.toBeNull();
    expect(screen.getByText("1. 개인정보 수집 항목")).toBeInTheDocument();
  });

  it("약관 보기 화면에는 동의 체크박스가 없다", () => {
    renderAt("/auth/terms");

    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
