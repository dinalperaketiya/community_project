import {z} from "zod";
import {roles} from "../accounts/permissions";
export const invitationEmail=z.email().max(254).transform(v=>v.toLowerCase());
export const invitationToken=z.string().regex(/^[a-f0-9]{64}$/, "Invalid invitation link.");
export const inviteInput=z.strictObject({email:invitationEmail,name:z.string().trim().max(120).default(""),role:z.enum(roles)});
export const signupInput=z.strictObject({
 token:invitationToken,
 email:invitationEmail,
 name:z.string().trim().min(1,"Enter your name.").max(120),
 password:z.string().min(14,"Use at least 14 characters.").max(256),
 confirmPassword:z.string().min(1).max(256),
}).refine(v=>v.password===v.confirmPassword,{path:["confirmPassword"],message:"Passwords do not match."});
