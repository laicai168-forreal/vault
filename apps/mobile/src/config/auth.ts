export const authConfig = {
  userPoolId: "us-east-1_ZZtovbzxr",
  clientId: "1rfcnq8a774inv07a9rlmp3vnd",
};

export const authRegion = authConfig.userPoolId.split("_")[0] || "us-east-1";
