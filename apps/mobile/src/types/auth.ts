export type AuthSession = {
  idToken: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  username: string;
};

export type LoginPayload = {
  userId: string;
  password: string;
};

export type RegisterPayload =
  | {
      method: "email";
      displayedName: string;
      identifier: string;
      password: string;
    }
  | {
      method: "phone";
      displayedName: string;
      identifier: string;
      password: string;
    };

export type ConfirmRegistrationPayload = {
  username: string;
  code: string;
};

export type ForgotPasswordRequestPayload = {
  username: string;
};

export type ForgotPasswordConfirmPayload = {
  username: string;
  code: string;
  newPassword: string;
};
