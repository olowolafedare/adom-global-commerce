export type CentralAuthIdentity = {
  subject: string;
  email?: string;
  name?: string;
};

export interface CentralAuthAdapter {
  validateSession(request: Request): Promise<CentralAuthIdentity | null>;
  signOut(request: Request): Promise<void>;
}

/**
 * Central Auth is not fabricated here. Configure an approved adapter only after
 * Xedruo supplies the production API contract and verifier for access tokens.
 */
export function createXedruoServerAuth(): CentralAuthAdapter {
  return {
    async validateSession() {
      return null;
    },
    async signOut() {},
  };
}
