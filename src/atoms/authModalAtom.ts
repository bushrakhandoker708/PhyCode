import { atom } from "recoil";

export type AuthFormName = "login" | "register" | "forgotPassword";

export interface AuthModalState {
  isOpen: boolean;
  type: AuthFormName;
}

export const authModalState = atom<AuthModalState>({
  key: "authModalState",
  default: { isOpen: false, type: "login" },
});

/** Kept in memory while the student moves between the forms. Passwords are never kept. */
export const authEmailState = atom<string>({ key: "authEmailState", default: "" });
