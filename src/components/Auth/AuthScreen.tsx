import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useRef } from "react";
import type { AuthFormName } from "@/atoms/authModalAtom";
import FlowerArt from "@/components/Brand/FlowerArt";
import Logo from "@/components/Brand/Logo";
import AuthForm from "@/components/Modals/AuthForm";
import { nextPath, withNext } from "@/lib/nextPath";
import { useAuth } from "./AuthProvider";

const PATHS: Record<AuthFormName, string> = { login: "/login", register: "/register", forgotPassword: "/forgot-password" };

/** The shared frame of the account pages: the form on the quiet wall, the flower in the light beside it. */
export const AccountFrame: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="grid min-h-screen text-ink lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
    <Head>
      <title>{`${title} - PhyCode`}</title>
    </Head>
    <div className="relative flex flex-col px-5 pb-8 sm:px-10">
      {/* On a phone the flower is a band behind the logo. */}
      <FlowerArt shape="tall" className="absolute inset-x-0 top-0 h-52 lg:hidden" style={{ maskImage: "linear-gradient(black 35%, transparent)" }} eager />
      <div className="absolute inset-x-0 top-0 h-52 bg-[linear-gradient(100deg,rgb(23_25_15/0.96)_42%,transparent_88%)] [mask-image:linear-gradient(black_35%,transparent)] lg:hidden" />
      <Link href="/" className="relative mt-5 inline-flex min-h-[44px] items-center self-start" aria-label="PhyCode home">
        <Logo />
      </Link>
      <main className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center pb-8 pt-32 lg:py-10">{children}</main>
    </div>
    <aside className="relative hidden border-l border-line lg:block">
      <div className="sticky top-0 h-screen">
        <FlowerArt shape="tall" className="absolute inset-0" eager />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-paper via-paper/75 to-transparent px-12 pb-12 pt-40 xl:px-16">
          <p className="max-w-lg font-heading text-4xl font-medium italic leading-[1.05] text-heading xl:text-5xl">Write the code. Then let the physics disagree.</p>
        </div>
      </div>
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
