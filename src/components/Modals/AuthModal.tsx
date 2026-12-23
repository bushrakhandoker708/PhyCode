import React from "react";
import { useRecoilState } from "recoil";
import { authModalState } from "@/atoms/authModalAtom";
import AuthForm from "./AuthForm";
import Dialog from "./Dialog";

const TITLE_ID = "auth-dialog-title";

/** Signs a student in without leaving their code. Everywhere else the forms have their own pages. */
const AuthModal: React.FC = () => {
  const [modal, setModal] = useRecoilState(authModalState);
  if (!modal.isOpen) return null;
  const close = () => setModal((prev) => ({ ...prev, isOpen: false }));
  return (
    <Dialog titleId={TITLE_ID} onClose={close}>
      <AuthForm type={modal.type} titleId={TITLE_ID} Heading="h2" show={(type) => setModal({ isOpen: true, type })} done={close} />
    </Dialog>
  );
};

export default AuthModal;
