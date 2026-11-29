import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Pill, ShieldCheck } from '@phosphor-icons/react';

export default function SplashAnimation({ onFinish }) {
  const [visible, setVisible] = useState(true);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const dismiss = () => {
      setVisible(false);
      if (onFinish) onFinish();
    };

    const timer = setTimeout(dismiss, shouldReduceMotion ? 350 : 1200);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        dismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onFinish, shouldReduceMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25, ease: 'easeOut' } }}
          onClick={() => {
            setVisible(false);
            if (onFinish) onFinish();
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-forest-950 text-white cursor-pointer select-none no-print"
        >
          {/* Subtle architectural grid accent (zero GPU-expensive blur filters) */}
          <div
            className="absolute inset-0 pointer-events-none opacity-25"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 42%, rgba(16, 185, 129, 0.22) 0%, rgba(4, 20, 16, 0) 60%)',
            }}
          />

          <div className="relative z-10 flex flex-col items-center max-w-md px-6 text-center">
            {/* Clinical Brand Monogram */}
            <motion.div
              initial={shouldReduceMotion ? false : { scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="w-16 h-16 rounded-2xl bg-forest-800 border border-emerald-500/40 shadow-lg mb-5 flex items-center justify-center"
            >
              <Pill size={34} weight="duotone" className="text-emerald-400" />
            </motion.div>

            {/* App Title */}
            <motion.h1
              initial={shouldReduceMotion ? false : { y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.08, duration: 0.3 }}
              className="text-3xl font-bold tracking-tight text-white mb-1.5 font-heading"
            >
              Rack Master
            </motion.h1>

            <p className="text-xs font-medium text-emerald-300/90 tracking-wide mb-5">
              Sarita Pharmacy · Dispensary Shelving Operations
            </p>

            {/* Hairline Progress Track */}
            <div className="w-44 h-1 bg-forest-800 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: shouldReduceMotion ? '100%' : '15%' }}
                animate={{ width: '100%' }}
                transition={{ duration: shouldReduceMotion ? 0.1 : 1.0, ease: 'easeOut' }}
                className="h-full bg-emerald-500 rounded-full"
              />
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-5 font-mono">
              <ShieldCheck size={13} weight="fill" className="text-emerald-500" />
              <span>Powered by Oasis Medteck · Click anywhere to continue</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
