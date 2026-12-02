import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const signUpMock = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signUp: signUpMock,
      signInWithPassword: vi.fn(),
      resend: vi.fn(),
    },
  },
}));

vi.mock("@tanstack/react-router", () => ({
  Link: () => <a data-testid="link" />,
  useNavigate: () => () => {},
}));

vi.mock("@/components/pawsos", () => ({
  PublicHeader: () => null,
  PublicFooter: () => null,
  Brand: () => null,
}));

import { AuthPage } from "@/components/pawsos-auth";

function fillAndSubmit() {
  fireEvent.change(screen.getByPlaceholderText("Your name"), { target: { value: "Test User" } });
  fireEvent.change(screen.getByPlaceholderText("you@example.com"), { target: { value: "test@example.com" } });
  fireEvent.change(screen.getByPlaceholderText("Create a password"), { target: { value: "pawpassword" } });
  fireEvent.submit(screen.getByRole("button", { name: "Create my account" }).closest("form")!);
}

describe("Signup role metadata", () => {
  beforeEach(() => {
    signUpMock.mockReset();
    signUpMock.mockResolvedValue({ data: { session: null, user: null }, error: null });
  });

  it("sends initial_role 'volunteer' when opened with the volunteer intent", async () => {
    render(<AuthPage mode="signup" initialRole="volunteer" />);

    const volunteerTab = screen.getByRole("button", { name: /Volunteer/ });
    expect(volunteerTab).toHaveClass("bg-card");

    fillAndSubmit();

    await waitFor(() => expect(signUpMock).toHaveBeenCalledTimes(1));
    expect(signUpMock.mock.calls[0][0].options.data).toEqual({
      full_name: "Test User",
      initial_role: "volunteer",
    });
  });

  it("sends initial_role 'reporter' for a normal neighbor signup", async () => {
    render(<AuthPage mode="signup" />);

    fillAndSubmit();

    await waitFor(() => expect(signUpMock).toHaveBeenCalledTimes(1));
    expect(signUpMock.mock.calls[0][0].options.data).toEqual({
      full_name: "Test User",
      initial_role: "reporter",
    });
  });

  it("picks up a late volunteer intent after mount (header opened the page first)", async () => {
    const { rerender } = render(<AuthPage mode="signup" />);

    rerender(<AuthPage mode="signup" initialRole="volunteer" />);

    fillAndSubmit();

    await waitFor(() => expect(signUpMock).toHaveBeenCalledTimes(1));
    expect(signUpMock.mock.calls[0][0].options.data.initial_role).toBe("volunteer");
  });

  it("lets the user switch from the volunteer intent back to neighbor", async () => {
    render(<AuthPage mode="signup" initialRole="volunteer" />);

    fireEvent.click(screen.getByRole("button", { name: /Neighbor/ }));
    fillAndSubmit();

    await waitFor(() => expect(signUpMock).toHaveBeenCalledTimes(1));
    expect(signUpMock.mock.calls[0][0].options.data.initial_role).toBe("reporter");
  });
});
