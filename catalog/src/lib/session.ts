/**
 * Connect these to your server. Until then they refuse everyone.
 * The server must also check every request: hiding a screen in the browser protects nothing.
 */
const missing = (what: string) => new Error(`${what} is not connected to a server yet. See src/lib/session.ts.`);

/** Refuse with the same message for a wrong email and a wrong password, and slow down who tries many times. */
export async function signIn(_credentials: { email: string; password: string }): Promise<void> {
  throw missing("Sign-in");
}

/** Send a link that confirms the email. When there is already an account, send an email that says so, and answer here as always. */
export async function signUp(_account: { name: string; email: string; password: string }): Promise<void> {
  throw missing("Creating an account");
}

/** Send a link that works once and for a short time. Answer the same when there is no such account. */
export async function recover(_email: string): Promise<void> {
  throw missing("Recovering a password");
}

/** After the server ends the session, also call `forgetRemote()` from src/lib/remote.ts, so the next person does not see old data. */
export async function signOut(): Promise<void> {
  throw missing("Signing out");
}
