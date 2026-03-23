import { render, screen, fireEvent } from "@testing-library/react";
import { vi } from "vitest";
import OnboardingFlow from "./OnboardingFlow.jsx";

const storeMock = {
  setProfile: vi.fn(),
  completeOnboarding: vi.fn(),
  loading: false,
  error: null
};

vi.mock("../store/useGuidanceStore.js", () => ({
  useGuidanceStore: (selector) => selector(storeMock)
}));

describe("OnboardingFlow", () => {
  it("renders welcome as first step", () => {
    render(<OnboardingFlow />);
    expect(screen.getByText("Welcome")).toBeInTheDocument();
    expect(screen.getByText("Step 1/6")).toBeInTheDocument();
  });

  it("moves to next step on continue", () => {
    render(<OnboardingFlow />);
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByText("Select your class")).toBeInTheDocument();
    expect(screen.getByText("Step 2/6")).toBeInTheDocument();
  });
});
