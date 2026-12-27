import "@/lib/safeStorage"; // First: pages keep working when the browser refuses storage.
import "@/styles/globals.css";                // Global CSS styles
import type { AppProps } from "next/app";     // Next.js App types
import Head from "next/head";                 // For SEO meta tags
import { RecoilRoot } from "recoil";          // State management
import { ToastContainer } from "react-toastify"; // Toast notifications
import "react-toastify/dist/ReactToastify.css";  // Toast styles
import React from "react";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/components/Auth/AuthProvider";
import ErrorBoundary from "@/components/Feedback/ErrorBoundary";
import AuthModal from "@/components/Modals/AuthModal";
import PhiGuide from "@/components/Phi/Guide";
import PhiDock from "@/components/Phi/PhiPanel";
import { PhiProvider } from "@/components/Phi/PhiProvider";

/** Each kind of page has its own light on the wall (globals.css). */
const lightFor = (path: string) =>
  path === "/" || path === "/auth"
    ? "desk"
    : path === "/404" || path === "/500"
      ? "gallery"
      : path.startsWith("/profile")
        ? "profile"
        : /^\/(problems|practice)/.test(path)
          ? "code"
          : /^\/(dsa|learn|review|search)/.test(path)
            ? "reading"
            : "desk";

export default function App({ Component, pageProps, router }: AppProps) {
  return (
    <RecoilRoot>
      {/* SEO and Head Metadata */}
      <Head>
        {/* Primary Title */}
        <title>PhyCode - Merge of Physics and Coding Concepts</title>

        {/* Primary Meta Tags */}
        <meta name="description" content="PhyCode is an innovative platform merging Physics problems with Coding challenges to enhance problem-solving skills." />
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />

        {/* Favicon */}
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />

        {/* Open Graph / Social Sharing */}
        <meta property="og:title" content="PhyCode - Physics meets Coding" />
        <meta property="og:description" content="Solve Physics-inspired coding problems and enhance your computational thinking with PhyCode." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://phy-code.vercel.app/" />
        <meta property="og:image" content="/favicon.png" />

        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="PhyCode - Physics meets Coding" />
        <meta name="twitter:description" content="Solve Physics-inspired coding problems and enhance your computational thinking with PhyCode." />
        <meta name="twitter:image" content="/favicon.png" />
      </Head>

      {/* Toast Notification Container */}
      <ToastContainer 
        position="top-center"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="dark"
      />

      <div className="wall" data-light={lightFor(router.pathname)} aria-hidden="true" />

      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <PhiProvider>
            <PhiGuide />
            <ErrorBoundary resetKey={router.asPath}>
              <Component {...pageProps} />
            </ErrorBoundary>
            <PhiDock />
          </PhiProvider>
          <AuthModal />
        </AuthProvider>
      </MotionConfig>
    </RecoilRoot>
  );
}
