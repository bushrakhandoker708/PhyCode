import React from "react";
import { useRecoilState } from "recoil";
import { authEmailState, type AuthFormName } from "@/atoms/authModalAtom";
import Login from "./Login";
import ResetPassword from "./ResetPassword";
import Signup from "./Signup";

export interface AuthFormProps {
  titleId: string;
  /** h1 on a page of its own, h2 in the dialog. */
  Heading: "h1" | "h2";
  email: string;
  setEmail: (email: string) => void;
  show: (type: AuthFormName) => void;
  done: () => void;
}

const FORMS = { login: Login, register: Signup, forgotPassword: ResetPassword };

const AuthForm: React.FC<{ type: AuthFormName } & Pick<AuthFormProps, "titleId" | "Heading" | "show" | "done">> = ({ type, done, ...rest }) => {
  const [email, setEmail] = useRecoilState(authEmailState);
  const Form = FORMS[type];
  return (
    <div data-testid="auth-form">
      <Form {...rest} email={email} setEmail={setEmail} done={() => (setEmail(""), done())} />
    </div>
  );
};

export default AuthForm;
