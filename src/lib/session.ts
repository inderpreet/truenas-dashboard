import { getIronSession, SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { config } from "@/lib/config";

export interface SessionData {
  username?: string;
  apiKey?: string;
  isLoggedIn: boolean;
}

export const sessionOptions: SessionOptions = {
  password: config.session.password,
  cookieName: config.session.cookieName,
  cookieOptions: {
    secure: config.session.secure,
    httpOnly: true,
    sameSite: "lax",
    maxAge: config.session.maxAge,
  },
};

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}
