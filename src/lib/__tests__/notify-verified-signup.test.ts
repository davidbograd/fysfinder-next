// Updated: 2026-12-09 - Admin signup email sends once, only after email confirmation.

const mockGetUserById = jest.fn();
const mockMaybeSingle = jest.fn();
const mockRelease = jest.fn();
const mockSendSignupNotification = jest.fn();

let alreadyNotified = false;

jest.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: {
      admin: {
        getUserById: (...args: unknown[]) => mockGetUserById(...args),
      },
    },
    from: () => ({
      update: (payload: { admin_signup_notified_at: string | null }) => ({
        eq: () =>
          payload.admin_signup_notified_at === null
            ? {
                eq: () => mockRelease(),
              }
            : {
                is: () => ({
                  select: () => ({
                    maybeSingle: () => mockMaybeSingle(),
                  }),
                }),
              },
      }),
    }),
  }),
}));

jest.mock("@/lib/email", () => ({
  sendNewUserSignupNotificationToAdmins: (...args: unknown[]) =>
    mockSendSignupNotification(...args),
}));

import { notifyAdminsOfVerifiedSignup } from "../notify-verified-signup";

const confirmedUser = {
  data: {
    user: {
      id: "user-2",
      email: "new-user@example.com",
      email_confirmed_at: "2026-12-09T12:00:00.000Z",
      user_metadata: { full_name: "Meta Name" },
    },
  },
  error: null,
};

describe("notifyAdminsOfVerifiedSignup", () => {
  beforeEach(() => {
    alreadyNotified = false;
    mockGetUserById.mockReset();
    mockMaybeSingle.mockReset();
    mockRelease.mockReset();
    mockSendSignupNotification.mockReset();

    mockGetUserById.mockResolvedValue(confirmedUser);
    mockMaybeSingle.mockImplementation(async () => {
      if (alreadyNotified) return { data: null, error: null };
      alreadyNotified = true;
      return {
        data: {
          full_name: "New User",
          email: "new-user@example.com",
          admin_signup_notified_at: "2026-12-09T12:00:00.000Z",
        },
        error: null,
      };
    });
    mockRelease.mockImplementation(async () => {
      alreadyNotified = false;
      return { error: null };
    });
    mockSendSignupNotification.mockResolvedValue({ success: true });
  });

  it("does not email admins when the address is still unconfirmed", async () => {
    mockGetUserById.mockResolvedValue({
      data: {
        user: {
          id: "user-2",
          email: "new-user@example.com",
          email_confirmed_at: null,
        },
      },
      error: null,
    });

    await expect(notifyAdminsOfVerifiedSignup("user-2")).resolves.toEqual({
      success: true,
    });
    expect(mockSendSignupNotification).not.toHaveBeenCalled();
    expect(mockMaybeSingle).not.toHaveBeenCalled();
  });

  it("emails admins once after confirmation and not on a later call", async () => {
    await expect(notifyAdminsOfVerifiedSignup("user-2")).resolves.toEqual({
      success: true,
    });
    await expect(notifyAdminsOfVerifiedSignup("user-2")).resolves.toEqual({
      success: true,
    });

    expect(mockSendSignupNotification).toHaveBeenCalledTimes(1);
    expect(mockSendSignupNotification).toHaveBeenCalledWith({
      full_name: "New User",
      email: "new-user@example.com",
    });
  });

  it("waits for the admin email before returning", async () => {
    let resolveEmail: ((value: { success: boolean }) => void) | undefined;
    mockSendSignupNotification.mockReturnValue(
      new Promise((resolve) => {
        resolveEmail = resolve;
      })
    );

    const resultPromise = notifyAdminsOfVerifiedSignup("user-2");
    let settled = false;
    resultPromise.then(() => {
      settled = true;
    });
    for (let i = 0; i < 10; i++) {
      await Promise.resolve();
    }

    expect(settled).toBe(false);
    expect(mockSendSignupNotification).toHaveBeenCalledTimes(1);

    resolveEmail?.({ success: true });
    await expect(resultPromise).resolves.toEqual({ success: true });
  });

  it("releases the claim when sending fails so a later verification can retry", async () => {
    mockSendSignupNotification
      .mockResolvedValueOnce({ success: false, error: "resend down" })
      .mockResolvedValueOnce({ success: true });

    await expect(notifyAdminsOfVerifiedSignup("user-2")).resolves.toEqual({
      success: false,
      error: "resend down",
    });
    expect(mockRelease).toHaveBeenCalledTimes(1);

    await expect(notifyAdminsOfVerifiedSignup("user-2")).resolves.toEqual({
      success: true,
    });
    expect(mockSendSignupNotification).toHaveBeenCalledTimes(2);
  });
});
