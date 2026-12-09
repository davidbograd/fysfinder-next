// Updated: 2026-12-09 - Callback notifies admins only after a confirmed email exchange.
import { GET } from "../route";

const mockExchangeCodeForSession = jest.fn();
const mockMaybeSingle = jest.fn();
const mockCreateUserProfile = jest.fn();
const mockNotifyAdmins = jest.fn();

jest.mock("@/app/actions/auth", () => ({
  createUserProfile: (...args: unknown[]) => mockCreateUserProfile(...args),
}));

jest.mock("@/lib/notify-verified-signup", () => ({
  notifyAdminsOfVerifiedSignup: (...args: unknown[]) => mockNotifyAdmins(...args),
}));

jest.mock("next/server", () => ({
  NextResponse: {
    redirect: (url: string) => ({
      headers: {
        get: (key: string) => (key.toLowerCase() === "location" ? url : null),
      },
    }),
  },
}));

jest.mock("@/app/utils/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      exchangeCodeForSession: (...args: unknown[]) =>
        mockExchangeCodeForSession(...args),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: (...args: unknown[]) => mockMaybeSingle(...args),
        }),
      }),
    }),
  }),
}));

describe("auth callback route", () => {
  beforeEach(() => {
    mockExchangeCodeForSession.mockReset();
    mockMaybeSingle.mockReset();
    mockCreateUserProfile.mockReset();
    mockNotifyAdmins.mockReset();
    mockNotifyAdmins.mockResolvedValue({ success: true });
  });

  const confirmedUser = {
    id: "user-1",
    email: "test@example.com",
    email_confirmed_at: "2026-12-09T12:00:00.000Z",
    user_metadata: { full_name: "Test User" },
  };

  it("redirects to signin error when code is missing", async () => {
    const response = await GET({ url: "https://www.fysfinder.dk/auth/callback" } as Request);
    expect(response.headers.get("location")).toBe(
      "https://www.fysfinder.dk/auth/signin?error=callback_error"
    );
  });

  it("redirects to verify when Supabase returns an oauth-style error (e.g. otp_expired)", async () => {
    const response = await GET({
      url: "https://www.fysfinder.dk/auth/callback?error=access_denied&error_code=otp_expired&next=%2Fdashboard",
    } as Request);
    expect(response.headers.get("location")).toBe(
      "https://www.fysfinder.dk/auth/verify?callbackError=otp_expired"
    );
    expect(mockExchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("redirects to verify when callback succeeds without next (e.g. email confirmation)", async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      data: { user: confirmedUser },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({ data: { id: "user-1" } });
    mockCreateUserProfile.mockResolvedValue(undefined);

    const response = await GET({
      url: "https://www.fysfinder.dk/auth/callback?code=abc",
    } as Request);

    expect(response.headers.get("location")).toBe(
      "https://www.fysfinder.dk/auth/verify"
    );
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(mockCreateUserProfile).not.toHaveBeenCalled();
    expect(mockNotifyAdmins).toHaveBeenCalledWith("user-1");
  });

  it("redirects to next path on successful callback", async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      data: { user: confirmedUser },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({ data: null });
    mockCreateUserProfile.mockResolvedValue(undefined);

    const response = await GET(
      {
        url: "https://www.fysfinder.dk/auth/callback?code=abc&next=/dashboard",
      } as Request
    );

    expect(response.headers.get("location")).toBe("https://www.fysfinder.dk/dashboard");
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(mockCreateUserProfile).toHaveBeenCalled();
    expect(mockNotifyAdmins).toHaveBeenCalledWith("user-1");
  });

  it("does not notify admins when the exchanged user is still unconfirmed", async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      data: {
        user: {
          ...confirmedUser,
          email_confirmed_at: null,
        },
      },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({ data: { id: "user-1" } });

    const response = await GET({
      url: "https://www.fysfinder.dk/auth/callback?code=abc",
    } as Request);

    expect(response.headers.get("location")).toBe(
      "https://www.fysfinder.dk/auth/verify"
    );
    expect(mockNotifyAdmins).not.toHaveBeenCalled();
  });

  it("waits for the admin notification before redirecting", async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      data: { user: confirmedUser },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({ data: { id: "user-1" } });

    let resolveNotify: ((value: { success: boolean }) => void) | undefined;
    mockNotifyAdmins.mockReturnValue(
      new Promise((resolve) => {
        resolveNotify = resolve;
      })
    );

    const resultPromise = GET({
      url: "https://www.fysfinder.dk/auth/callback?code=abc",
    } as Request);

    let settled = false;
    resultPromise.then(() => {
      settled = true;
    });
    for (let i = 0; i < 10; i++) {
      await Promise.resolve();
    }

    expect(settled).toBe(false);
    expect(mockNotifyAdmins).toHaveBeenCalledTimes(1);

    resolveNotify?.({ success: true });
    const response = await resultPromise;
    expect(response.headers.get("location")).toBe(
      "https://www.fysfinder.dk/auth/verify"
    );
  });
});
