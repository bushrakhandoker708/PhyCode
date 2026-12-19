import React, { useState } from "react";
import { useRecoilState } from "recoil";
import { authModalState, type AuthModalState } from "@/atoms/authModalAtom";
import Dialog from "./Dialog";
import Login from "./Login";
import ResetPassword from "./ResetPassword";
import Signup from "./Signup";

export interface AuthFormProps {
  titleId: string;
  email: string;
  setEmail: (email: string) => void;
  show: (type: AuthModalState["type"]) => void;
  close: () => void;
}

const FORMS = { login: Login, register: Signup, forgotPassword: ResetPassword };
const TITLE_ID = "auth-dialog-title";

/** Mounted once in _app, so sign-in opens on every page. */
const AuthModal: React.FC = () => {
  const [modal, setModal] = useRecoilState(authModalState);
  // Kept while the student moves between the forms. Each form holds its own password, so that is dropped.
  const [email, setEmail] = useState("");

  if (!modal.isOpen) return null;
  const close = () => setModal((prev) => ({ ...prev, isOpen: false }));
  const Form = FORMS[modal.type];
  return (
    <Dialog titleId={TITLE_ID} onClose={close}>
      <Form titleId={TITLE_ID} email={email} setEmail={setEmail} show={(type) => setModal({ isOpen: true, type })} close={close} />
    </Dialog>
  );
};

export default AuthModal;
