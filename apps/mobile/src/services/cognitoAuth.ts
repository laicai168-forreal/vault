import { authConfig, authRegion } from "../config/auth";
import {
  AuthSession,
  ConfirmRegistrationPayload,
  ForgotPasswordConfirmPayload,
  ForgotPasswordRequestPayload,
  LoginPayload,
  RegisterPayload,
} from "../types/auth";

const endpoint = `https://cognito-idp.${authRegion}.amazonaws.com/`;

type CognitoResponse = {
  AuthenticationResult?: {
    IdToken?: string;
    AccessToken?: string;
    RefreshToken?: string;
    ExpiresIn?: number;
  };
};

export class CognitoRequestError extends Error {
  constructor(message: string, readonly code: string) {
    super(message);
    this.name = code;
  }
}

const INVALID_SESSION_ERROR_CODES = new Set([
  "NotAuthorizedException",
  "UserNotFoundException",
  "PasswordResetRequiredException",
]);

export function isInvalidCognitoSessionError(error: unknown) {
  return (
    error instanceof CognitoRequestError &&
    INVALID_SESSION_ERROR_CODES.has(error.code)
  );
}

async function cognitoRequest<TBody extends Record<string, unknown>>(
  target: string,
  body: TBody
) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-amz-json-1.1",
      "X-Amz-Target": `AWSCognitoIdentityProviderService.${target}`,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok) {
    const errorMessage =
      data?.message || data?.Message || "Cognito request failed";
    const errorName = data?.__type?.split("#").pop() || data?.code || "Error";
    throw new CognitoRequestError(errorMessage, errorName);
  }

  return data as CognitoResponse;
}

function buildSession(
  username: string,
  result: CognitoResponse["AuthenticationResult"]
): AuthSession {
  if (!result?.IdToken || !result?.AccessToken || !result?.RefreshToken) {
    throw new Error("Authentication result is incomplete.");
  }

  const expiresIn = result.ExpiresIn || 3600;
  return {
    idToken: result.IdToken,
    accessToken: result.AccessToken,
    refreshToken: result.RefreshToken,
    expiresAt: Date.now() + expiresIn * 1000,
    username,
  };
}

export async function signInWithCognito(
  payload: LoginPayload
): Promise<AuthSession> {
  const data = await cognitoRequest("InitiateAuth", {
    AuthFlow: "USER_PASSWORD_AUTH",
    ClientId: authConfig.clientId,
    AuthParameters: {
      USERNAME: payload.userId,
      PASSWORD: payload.password,
    },
  });

  return buildSession(payload.userId, data.AuthenticationResult);
}

export async function refreshCognitoSession(
  username: string,
  refreshToken: string
): Promise<AuthSession> {
  const data = await cognitoRequest("InitiateAuth", {
    AuthFlow: "REFRESH_TOKEN_AUTH",
    ClientId: authConfig.clientId,
    AuthParameters: {
      REFRESH_TOKEN: refreshToken,
    },
  });

  return {
    ...buildSession(username, {
      ...data.AuthenticationResult,
      RefreshToken: refreshToken,
    }),
    refreshToken,
  };
}

export async function signUpWithCognito(payload: RegisterPayload) {
  const attributes =
    payload.method === "email"
      ? [
          { Name: "email", Value: payload.identifier },
          { Name: "preferred_username", Value: payload.displayedName },
        ]
      : [
          { Name: "phone_number", Value: payload.identifier },
          { Name: "preferred_username", Value: payload.displayedName },
        ];

  return cognitoRequest("SignUp", {
    ClientId: authConfig.clientId,
    Username: payload.identifier,
    Password: payload.password,
    UserAttributes: attributes,
  });
}

export async function confirmCognitoRegistration(
  payload: ConfirmRegistrationPayload
) {
  return cognitoRequest("ConfirmSignUp", {
    ClientId: authConfig.clientId,
    Username: payload.username,
    ConfirmationCode: payload.code,
  });
}

export async function resendCognitoRegistrationCode(username: string) {
  return cognitoRequest("ResendConfirmationCode", {
    ClientId: authConfig.clientId,
    Username: username,
  });
}

export async function requestForgotPasswordCode(
  payload: ForgotPasswordRequestPayload
) {
  return cognitoRequest("ForgotPassword", {
    ClientId: authConfig.clientId,
    Username: payload.username,
  });
}

export async function confirmForgotPassword(
  payload: ForgotPasswordConfirmPayload
) {
  return cognitoRequest("ConfirmForgotPassword", {
    ClientId: authConfig.clientId,
    Username: payload.username,
    ConfirmationCode: payload.code,
    Password: payload.newPassword,
  });
}
