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

/** The shared frame of the account pages: one painting, with the form on its dark side and the flower in the light. */
export const AccountFrame: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="relative flex min-h-screen flex-col text-ink">
    <Head>
      <title>{`${title} - PhyCode`}</title>
    </Head>
    {/* A narrow window slides the painting to the right, so the form keeps its dark side. */}
    <FlowerArt shape="still" className="fixed inset-y-0 left-[14%] right-[-14%] hidden [mask-image:linear-gradient(90deg,transparent,black_18%)] lg:block xl:left-0 xl:right-0 xl:[mask-image:none]" eager />
    {/* On a phone the flower is a band behind the logo. */}
    <FlowerArt shape="tall" className="absolute inset-x-0 top-0 h-64 lg:hidden" style={{ maskImage: "linear-gradient(black 45%, transparent)" }} eager />
    <div className="absolute inset-x-0 top-0 h-64 bg-[linear-gradient(100deg,rgb(22_22_11/0.92)_34%,transparent_80%)] [mask-image:linear-gradient(black_45%,transparent)] lg:hidden" />

    <Link href="/" className="relative ml-5 mt-5 inline-flex min-h-[44px] items-center self-start sm:ml-10 xl:ml-16" aria-label="PhyCode home">
      <Logo />
    </Link>
    <div className="relative flex flex-1 items-center px-5 pb-10 pt-40 sm:px-10 lg:pt-6 xl:px-16">
      <main className="mx-auto w-full max-w-md lg:mx-0 2xl:max-w-lg xl:ml-[3vw]">{children}</main>
    </div>
    <p className="pointer-events-none absolute bottom-6 right-12 hidden text-right font-heading text-[1.6rem] font-medium italic leading-[1.15] text-heading xl:block 2xl:bottom-10 2xl:text-4xl 2xl:leading-[1.15]">
      <span className="block">Nature writes in mathematics.</span> <span className="block">We learn to read it through code.</span>
    </p>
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
