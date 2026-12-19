import React, { useCallback, useEffect, useState, useRef } from 'react';
import Navbar from '@/components/Navbar/Navbar';
import { BeakerIcon, CodeBracketIcon } from '@heroicons/react/24/solid';
import { useRouter } from 'next/router';
import { useRecoilState } from 'recoil';
import { useAuth } from '@/components/Auth/AuthProvider';
import { authModalState } from '@/atoms/authModalAtom';
import Particles from '@/components/particles/particles';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { TypeAnimation } from 'react-type-animation';

const AuthPage = () => {
  const [authModal, setAuthModalState] = useRecoilState(authModalState);
  const router = useRouter();
  const { user } = useAuth();
  const [isMobile, setIsMobile] = useState(false);
  const prefersReduced = useReducedMotion();
  const heroRef = useRef<HTMLDivElement | null>(null);
  const magneticRef = useRef<HTMLButtonElement | null>(null);
  const { scrollYProgress } = useScroll();
  const yParallax = useTransform(scrollYProgress, [0, 1], [0, -44]);

  // Signed-in students do not need this page. Wait for an open form to finish first.
  useEffect(() => {
    if (user && !authModal.isOpen) router.replace('/');
  }, [user, authModal.isOpen, router]);

  useEffect(() => {
    const checkMobile = () => setIsMobile(typeof window !== 'undefined' && window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const openLoginModal = useCallback(() => setAuthModalState({ isOpen: true, type: 'login' }), [setAuthModalState]);

  useEffect(() => {
    if (!isMobile || prefersReduced) return;
    const el = heroRef.current;
    if (!el || typeof window === 'undefined') return;

    const onOrientation = (ev: DeviceOrientationEvent) => {
      const g = ev.gamma ?? 0;
      const b = ev.beta ?? 0;
      const rx = Math.max(-12, Math.min(12, (b - 45) / 6));
      const ry = Math.max(-16, Math.min(16, g / 6));
      el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    };

    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [isMobile, prefersReduced]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target && (e.target as HTMLElement).tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || document.querySelector('[role="dialog"]')) return;
      if (e.key?.toLowerCase() === 'l') {
        e.preventDefault(); // Otherwise the letter lands in the email field.
        openLoginModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openLoginModal]);

  useEffect(() => {
    const btn = magneticRef.current;
    if (!btn) return;
    const onMove = (e: MouseEvent) => {
      if (isMobile) return;
      const rect = btn.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      btn.style.transform = `translate(${dx * 0.06}px, ${dy * 0.04}px) scale(1.035)`;
    };
    const reset = () => (btn.style.transform = 'translate(0,0) scale(1)');

    btn.addEventListener('mousemove', onMove);
    btn.addEventListener('mouseleave', reset);
    return () => {
      btn.removeEventListener('mousemove', onMove);
      btn.removeEventListener('mouseleave', reset);
    };
  }, [isMobile]);

  const handleCTAClick = (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    const target = e.currentTarget;
    const rect = target.getBoundingClientRect();
    const span = document.createElement('span');
    const size = Math.max(rect.width, rect.height) * 1.2;
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    span.style.position = 'absolute';
    span.style.left = `${x}px`;
    span.style.top = `${y}px`;
    span.style.width = span.style.height = `${size}px`;
    span.style.borderRadius = '50%';
    span.style.background = 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.18), rgba(255,255,255,0.06))';
    span.style.transform = 'scale(0)';
    span.style.opacity = '0.95';
    span.style.pointerEvents = 'none';
    span.style.transition = 'transform 650ms cubic-bezier(.2,.9,.2,1), opacity 650ms';
    target.appendChild(span);
    requestAnimationFrame(() => (span.style.transform = 'scale(1)'));
    setTimeout(() => span.style.opacity = '0', 420);
    setTimeout(() => span.remove(), 800);

    if (navigator.vibrate) navigator.vibrate(12);

    openLoginModal();
  };

  const inlineCss = `

    .svg-stroke { filter: drop-shadow(0 6px 18px rgba(0,0,0,0.45)); }
  `;

  return (
    <div className="relative min-h-screen w-full bg-slateBlack text-softSilver overflow-hidden font-sans antialiased">
      <style dangerouslySetInnerHTML={{ __html: inlineCss }} />

      <Particles />

      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-36 -top-20 w-[46vw] h-[46vw] rounded-full bg-gradient-to-br from-tealBlue/18 to-deepPlum/6 blur-[140px]" />
        <div className="absolute -right-32 -bottom-16 w-[42vw] h-[42vw] rounded-full bg-gradient-to-tr from-goldenAmber/12 to-softOrange/6 blur-[120px]" />
      </div>

      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] bg-[size:40px_40px] opacity-[0.04]" />

      <div className="relative z-10">
        <Navbar />

        <main className="min-h-[85vh] flex items-center justify-center">
          <section className="w-full flex flex-col items-center text-center gap-6">

            <motion.div
              ref={heroRef}
              style={{ y: yParallax }}
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9 }}
              className="relative flex flex-col items-center justify-center max-w-5xl"
              aria-hidden={false}
            >

              <div className="relative flex items-center justify-center select-none">
                <h1
                  className="text-goldenAmber tracking-tight font-heading font-bold"
                  style={{
                    fontSize: isMobile ? '18.5vw' : '12.8vw',
                   
                  }}
                >
                  PhyCode
                </h1>
              </div>

              <div className="mt-4 flex flex-col items-center gap-2 px-4">
                {prefersReduced ? (
                  <p className="italic text-sm sm:text-base md:text-lg">Code the universe — learn by building.</p>
                ) : (
                <TypeAnimation
                  sequence={[
                    'Code the universe — learn by building.',
                    4200,
                    'Simulate. Visualize. Optimize.',
                    4200,
                    'From Newton to algorithms — one playground.',
                    4200,
                  ]}
                  wrapper="p"
                  aria-label="Code the universe. Learn by building."
                  cursor
                  repeat={Infinity}
                  className="italic text-sm sm:text-base md:text-lg text-softSilver/90 max-w-3xl"
                  speed={36}
                  deletionSpeed={42}
                />
                )}

                <p className="text-xs sm:text-sm text-muted mt-1">Interactive physics simulations • Visual DSA • Timed challenges</p>
              </div>

            </motion.div>

            <div className="mt-8 flex flex-col items-center gap-4 w-full">
              <div className="flex flex-col sm:flex-row items-center gap-4">

                <motion.button
                  ref={magneticRef}
                  onClick={handleCTAClick}
                  whileTap={{ scale: 0.985 }}
                  className="relative overflow-hidden rounded-full py-3 px-8 font-semibold text-slateBlack bg-gradient-to-r from-accent to-goldenAmber shadow-[0_18px_60px_rgba(252,197,123,0.18)]"
                  aria-haspopup="dialog"
                >
                  <span className="ripple-cta" aria-hidden />
                  Practise — Start Now
                </motion.button>

                <motion.a
                  href="/dsa"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="inline-flex items-center gap-3 border-2 border-accent bg-charcoalBlack text-accent font-semibold py-3 px-6 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tealBlue"
                >
                  <CodeBracketIcon className="w-5 h-5 text-accent" />
                  Learn to Code
                </motion.a>

                <motion.a
                  href="/gravity.html"
                  whileHover={{ y: -3 }}
                  className="inline-flex items-center gap-2 bg-charcoalBlack text-softSilver font-medium py-3 px-5 rounded-full border border-line"
                >
                  <BeakerIcon className="w-5 h-5" />
                  Explore Labs
                </motion.a>
              </div>

              <div className="mt-2 flex flex-col sm:flex-row  gap-3 text-xs text-muted">
                <span>
                  Press <kbd className="px-2 py-1 bg-charcoalBlack/60 rounded">L</kbd> to open login
                </span>
                <span>•</span>
                <span>Built for learners, coders & curious minds</span>
              </div>
            </div>

          </section>
        </main>
      </div>
    </div>
  );
};

export default AuthPage;