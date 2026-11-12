import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Pill, Sparkle } from '@phosphor-icons/react';

export default function SplashAnimation({ onFinish }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      if (onFinish) onFinish();
    }, 2200);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setVisible(false);
        if (onFinish) onFinish();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onFinish]);

  if (!visible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.5, ease: 'easeInOut' } }}
        onClick={() => {
          setVisible(false);
          if (onFinish) onFinish();
        }}
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-white cursor-pointer select-none"
      >
        {/* Subtle background ambient blur */}
        <div className="absolute inset-0 bg-radial from-emerald-950/40 via-slate-950 to-slate-950 pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center max-w-md px-6 text-center">
          {/* Brand Emblem */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0, rotate: -10 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-emerald-600 to-emerald-400 p-0.5 shadow-2xl shadow-emerald-500/20 mb-6 flex items-center justify-center"
          >
            <div className="w-full h-full bg-slate-900 rounded-[14px] flex items-center justify-center">
              <Pill size={40} weight="duotone" className="text-emerald-400" />
            </div>
          </motion.div>

          {/* App Title */}
          <motion.h1
            initial={{ y: 15, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="text-4xl font-bold tracking-tight text-white mb-2 font-heading"
          >
            Rack Master
          </motion.h1>

          {/* Brand Subtitle */}
          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.5 }}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-800/60 text-emerald-300 text-xs font-medium tracking-wide uppercase mb-6"
          >
            <Sparkle size={13} weight="fill" className="text-emerald-400" />
            <span>Powered by Oasis Medteck</span>
          </motion.div>

          {/* Loading Progress Bar */}
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 180, opacity: 1 }}
            transition={{ delay: 0.4, duration: 1.4, ease: 'easeInOut' }}
            className="h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 rounded-full overflow-hidden relative shadow-sm"
          >
            <motion.div
              animate={{ x: [-180, 180] }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
              className="w-1/2 h-full bg-white/40 blur-xs"
            />
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            transition={{ delay: 0.6 }}
            className="text-[11px] text-slate-400 mt-4 tracking-wider uppercase font-mono"
          >
            Initializing Pharmacy Engine · Click to skip
          </motion.p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
