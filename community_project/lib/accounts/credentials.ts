import {z} from "zod";

export const accountEmail = z.email().max(254).transform(value=>value.toLowerCase());
export const username = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{0,79}$/,"Use letters, numbers, dots, hyphens or underscores.");
export const identifier = z.string().trim().max(254).toLowerCase().refine(
 value=>accountEmail.safeParse(value).success||username.safeParse(value).success,"Enter an email address, username or university ID.",
);
export const newPassword = z.string().min(14,"Use at least 14 characters.").max(256);
export const resetToken = z.string().regex(/^[0-9a-f]{64}$/,"Invalid reset link.");
export function accountLookup(value:string) {return value.includes("@")?{email:value}:{username:value}}
