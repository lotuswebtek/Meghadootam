export function verificationBypassed(env: NodeJS.ProcessEnv = process.env) {
  return env.DEV_BYPASS_VERIFICATION === "true" && env.NODE_ENV !== "production";
}

export function isVerifiedMember(status: string, env: NodeJS.ProcessEnv = process.env) {
  return verificationBypassed(env) || status === "VERIFIED";
}
