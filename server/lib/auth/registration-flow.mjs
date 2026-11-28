export type RegistrationInput = {
  phoneNumber: string;
  countryCode: string;
  password: string;
  displayName: string;
};

export async function completeRegistration(
  env: unknown,
  input: RegistrationInput,
  dependencies: {
    register(input: RegistrationInput): Promise<{
      user: { id: string; xedruoId: string; status: string };
      registration: { status: string; continuationToken: string };
    }>;
    ensureAccount(identity: { id: string; email: string | null }): Promise<{
      id: string;
      email: string | null;
      name: string | null;
    }>;
  },
) {
  const result = await dependencies.register(input);
  if (
    !result.user?.id ||
    result.user.status !== "pending_google_link" ||
    result.registration?.status !== "pending_google_link" ||
    !result.registration.continuationToken
  ) {
    throw new Error("Central Auth returned an invalid registration response.");
  }

  const account = await dependencies.ensureAccount({
    id: result.user.id,
    email: null,
  });
  return {
    accountId: account.id,
    centralIdentityId: result.user.id,
    continuationToken: result.registration.continuationToken,
    xedruoId: result.user.xedruoId,
  };
}

export async function completeGoogleLink(
  env: unknown,
  code: string,
  expectedIdentityId: string,
  expectedAccountId: string,
  expectedRegistrationKey: string,
  dependencies: {
    exchange(code: string): Promise<{
      tokens: { accessToken: string; refreshToken: string; expiresIn: number };
      session?: { expiresAt?: string };
    }>;
    getIdentity(accessToken: string): Promise<{ user: { id: string; email: string | null } }>;
    ensureAccount(identity: { id: string; email: string | null }): Promise<{
      id: string;
      email: string | null;
      name: string | null;
    }>;
    createSession(input: {
      userId: string;
      accessToken: string;
      refreshToken: string;
      accessTokenExpiresAt: Date;
      expiresAt: Date;
      userAgent?: string | null;
      secure: boolean;
    }): Promise<{
      rawToken: string;
      sessionExpiresAt: Date;
      cookieHeader: string;
    }>;
  },
  userAgent?: string | null,
  secure = false,
) {
  const result = await dependencies.exchange(code);
  if (!result.tokens?.accessToken || !result.tokens.refreshToken) {
    throw new Error("Central Auth returned an invalid exchange response.");
  }

  const identity = await dependencies.getIdentity(result.tokens.accessToken);
  if (!identity.user?.id || identity.user.id !== expectedIdentityId) {
    throw new Error("Central Auth identity did not match the registration.");
  }

  const account = await dependencies.ensureAccount(identity.user);
  if (account.id !== expectedAccountId) {
    throw new Error("Adom account did not match the registration.");
  }

  const expiresAt =
    result.session?.expiresAt
      ? new Date(result.session.expiresAt)
      : new Date(Date.now() + result.tokens.expiresIn * 1000);
  if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date()) {
    throw new Error("Central Auth returned an invalid session expiry.");
  }

  const sessionResult = await dependencies.createSession({
    userId: account.id,
    accessToken: result.tokens.accessToken,
    refreshToken: result.tokens.refreshToken,
    accessTokenExpiresAt: new Date(
      Date.now() + result.tokens.expiresIn * 1000,
    ),
    expiresAt,
    userAgent,
    secure,
  });

  return {
    rawToken: sessionResult.rawToken,
    sessionExpiresAt: sessionResult.sessionExpiresAt,
    cookieHeader: sessionResult.cookieHeader,
  };
}
