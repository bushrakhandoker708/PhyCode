import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useRef } from "react";
import type { AuthFormName } from "@/atoms/authModalAtom";
import Logo from "@/components/Brand/Logo";
import Sunflower from "@/components/Brand/Sunflower";
import AuthForm from "@/components/Modals/AuthForm";
import { nextPath, withNext } from "@/lib/nextPath";
import { useAuth } from "./AuthProvider";

const PATHS: Record<AuthFormName, string> = { login: "/login", register: "/register", forgotPassword: "/forgot-password" };

/** The shared frame of the account pages: what you are doing on one side, the flower on the other. */
export const AccountFrame: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="grid min-h-screen text-ink lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
    <Head>
      <title>{`${title} - PhyCode`}</title>
    </Head>
    <div className="flex flex-col px-5 py-6 sm:px-10">
      <Link href="/" className="inline-flex min-h-[44px] items-center self-start" aria-label="PhyCode home">
        <Logo />
      </Link>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</main>
    </div>
    <aside className="hidden flex-col justify-center border-l border-line p-12 lg:flex xl:px-20">
      <p className="max-w-lg font-heading text-4xl leading-tight text-heading xl:text-5xl">Write the code. Then let the physics disagree.</p>
      <Sunflower className="mt-6 max-h-[60vh]" />
    </aside>
  </div>
);

const AuthScreen: React.FC<{ type: AuthFormName; title: string }> = ({ type, title }) => {
  const router = useRouter();
  const { user } = useAuth();
  const submitted = useRef(false);
  const next = nextPath(router.query.next);

  // A student who is already signed in does not need this page. After a submit the form decides when it is finished.
  useEffect(() => {
    if (router.isReady && user && !submitted.current) router.replace(next);
  }, [router, user, next]);

  return (
    <AccountFrame title={title}>
      <div onSubmitCapture={() => (submitted.current = true)}>
        <AuthForm type={type} titleId="auth-title" Heading="h1" show={(form) => router.push(withNext(PATHS[form], next))} done={() => router.replace(next)} />
      </div>
    </AccountFrame>
  );
};

export default AuthScreen;
