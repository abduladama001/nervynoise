import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { EDITORIAL_EASE } from './EditorialMotion';

interface WordmarkProps {
  className?: string;
  withEcho?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  surface?: 'paper' | 'petrol';
  animateEntrance?: boolean;
}

/**
 * Stacked lowercase wordmark:
 * - On Paper/Night: "nervy" in Ink (#0C1F1E / #F3EDE2) stacked over "noise" in a rounded frosted Signal Red (#DC3322 / #FF6A52) glass mark
 * - On Petrol (#07524C): "nervy" in Paper (#F3EDE2) stacked over "noise" in rounded Mango (#C9A24B) glass
 */
export function StackedWordmark({
  className = '',
  withEcho = false,
  size = 'md',
  surface = 'paper',
  animateEntrance = false,
}: WordmarkProps) {
  const prefersReduced = useReducedMotion();
  const shouldAnimate = animateEntrance && !prefersReduced;

  const sizeMap = {
    sm: 'text-[1.12rem] leading-[0.95]',
    md: 'text-[1.45rem] leading-[0.95]',
    lg: 'text-[2.25rem] leading-[0.92]',
    xl: 'text-[3.25rem] sm:text-[4.15rem] leading-[0.9]',
  };

  const noiseChipMap = {
    sm: 'rounded-lg px-2 py-[2px] mt-[2px]',
    md: 'rounded-xl px-2.5 py-[3px] mt-[3px]',
    lg: 'rounded-xl px-3.5 py-1 mt-1',
    xl: 'rounded-2xl px-4 py-1.5 mt-1.5',
  };

  const isPetrol = surface === 'petrol';

  return (
    <span
      className={`inline-flex flex-col items-start font-display font-extrabold tracking-[-0.04em] lowercase select-none whitespace-nowrap shrink-0 ${sizeMap[size]} ${className}`}
      aria-label="Nervy Noise"
    >
      <motion.span
        initial={shouldAnimate ? { opacity: 0, y: 4 } : false}
        animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
        className={`block pl-0.5 ${
          isPetrol ? 'text-[#F6F2EA]' : 'text-[#0C1F1E] dark:text-[#E6EFEC]'
        }`}
      >
        nervy
      </motion.span>
      <span className="relative inline-block">
        {withEcho && (
          <motion.span
            aria-hidden="true"
            initial={shouldAnimate ? { opacity: 0, scale: 0.92 } : false}
            animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
            transition={{ duration: 0.36, delay: 0.14, ease: EDITORIAL_EASE }}
            className={`absolute inset-0 translate-x-[2px] translate-y-[2px] pointer-events-none select-none transition-transform duration-200 ease-out group-hover:translate-x-[3px] group-hover:translate-y-[3px] ${noiseChipMap[size]} ${
              isPetrol
                ? 'bg-[#C9A24B]/25'
                : 'bg-[#DC3322]/22 dark:bg-[#FF5A45]/24'
            }`}
          />
        )}
        <motion.span
          initial={shouldAnimate ? { opacity: 0, y: 6, scale: 0.96 } : false}
          animate={shouldAnimate ? { opacity: 1, y: 0, scale: 1 } : undefined}
          transition={{ duration: 0.34, delay: 0.08, ease: EDITORIAL_EASE }}
          className={`relative block backdrop-blur-md transition-transform duration-200 ${noiseChipMap[size]} ${
            isPetrol
              ? 'bg-[#C9A24B]/92 text-[#0C1F1E] border border-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_6px_16px_-6px_rgba(201, 162, 75,0.45)]'
              : 'bg-[#DC3322] text-[#FFFFFF] border border-white/25 dark:bg-[#DC3322] dark:text-[#FFFFFF] dark:border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_8px_18px_-6px_rgba(220,51,34,0.45)]'
          }`}
        >
          noise
        </motion.span>
      </span>
    </span>
  );
}

/**
 * Startup logo animation overlay framed inside the Petrol Mist frosted-glass canvas.
 */
export function BrandIntroSplash({
  visible,
  onComplete,
}: {
  visible: boolean;
  onComplete: () => void;
}) {
  const prefersReduced = useReducedMotion();

  React.useEffect(() => {
    if (!visible) return;
    if (prefersReduced) {
      onComplete();
      return;
    }
    const timer = window.setTimeout(onComplete, 1150);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        onComplete();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [visible, prefersReduced, onComplete]);

  if (!visible || prefersReduced) return null;

  return (
    <motion.div
      key="brand-intro-splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
      onClick={onComplete}
      aria-label="Nervy Noise startup logo animation"
      className="no-print fixed inset-0 z-50 flex items-center justify-center nn-canvas-bg px-6 cursor-pointer select-none overflow-hidden"
    >
      <div aria-hidden="true" className="nn-paper-grain" />

      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.38, ease: EDITORIAL_EASE }}
        className="relative nn-glass rounded-xl px-11 py-9 sm:px-16 sm:py-12 flex flex-col items-center gap-6"
      >
        <div
          className="inline-flex flex-col items-start font-display font-extrabold tracking-[-0.04em] lowercase text-[3.4rem] sm:text-[4.4rem] leading-[0.9]"
          aria-hidden="true"
        >
          <div className="overflow-hidden pl-1 pb-1">
            <motion.span
              initial={{ y: '105%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{ duration: 0.38, delay: 0.06, ease: EDITORIAL_EASE }}
              className="block text-[#0C1F1E] dark:text-[#E6EFEC]"
            >
              nervy
            </motion.span>
          </div>
          <div className="relative inline-block mt-1">
            <motion.span
              initial={{ opacity: 0, x: 0, y: 0 }}
              animate={{ opacity: 1, x: 4, y: 4 }}
              transition={{ duration: 0.36, delay: 0.28, ease: EDITORIAL_EASE }}
              className="absolute inset-0 rounded-xl bg-[#DC3322]/22 dark:bg-[#FF5A45]/24 pointer-events-none"
            />
            <motion.span
              initial={{ y: 18, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.16, ease: EDITORIAL_EASE }}
              className="relative block rounded-xl px-4 sm:px-5 py-1.5 bg-[#DC3322] text-[#FFFFFF] border border-white/25 dark:border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_12px_28px_-8px_rgba(220,51,34,0.48)]"
            >
              noise
            </motion.span>
          </div>
        </div>

        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.44, delay: 0.32, ease: EDITORIAL_EASE }}
          style={{ originX: 0.5 }}
          className="w-36 h-[3px] rounded-full bg-gradient-to-r from-[#07524C] via-[#DC3322] to-[#C9A24B] dark:from-[#C9A24B] dark:via-[#FF5A45] dark:to-[#07524C]"
        />
      </motion.div>
    </motion.div>
  );
}

/**
 * Separated NN Monogram — bold geometric typographic monogram.
 */
export function NNMonogram({
  className = 'w-8 h-8',
  surface = 'paper',
}: {
  className?: string;
  surface?: 'paper' | 'petrol';
}) {
  const isPetrol = surface === 'petrol';
  return (
    <svg
      viewBox="0 0 64 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 36V4H11.5L23.5 23.5V4H29.5V36H22L10 16.5V36H4Z"
        className={isPetrol ? 'fill-[#F6F2EA]' : 'fill-[#0C1F1E] dark:fill-[#E6EFEC]'}
      />
      <path
        d="M36.5 38V6H44L56 25.5V6H62V38H54.5L42.5 18.5V38H36.5Z"
        className={isPetrol ? 'fill-[#C9A24B]' : 'fill-[#DC3322] dark:fill-[#FF5A45]'}
        opacity="0.24"
      />
      <path
        d="M34.5 36V4H42L54 23.5V4H60V36H52.5L40.5 16.5V36H34.5Z"
        className={isPetrol ? 'fill-[#C9A24B]' : 'fill-[#DC3322] dark:fill-[#FF5A45]'}
      />
    </svg>
  );
}

/**
 * Single N Mark with restrained echo offset.
 */
export function SingleNMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M7 31V5H13.5L24.5 22.5V5H30.5V31H24L13 13.5V31H7Z"
        className="fill-[#DC3322] dark:fill-[#FF5A45]"
        opacity="0.26"
        transform="translate(2.5, 2)"
      />
      <path
        d="M6 30V4H12.5L23.5 21.5V4H29.5V30H23L12 12.5V30H6Z"
        className="fill-[#0C1F1E] dark:fill-[#E6EFEC]"
      />
    </svg>
  );
}

/**
 * Publication Stamp — architectural imprint mark for issue covers and colophon.
 */
export function PublicationStamp({
  className = '',
  issueNumber,
  surface = 'paper',
}: {
  className?: string;
  issueNumber?: number;
  surface?: 'paper' | 'petrol';
}) {
  const isPetrol = surface === 'petrol';
  return (
    <div
      className={`inline-flex items-center gap-3 rounded-xl border px-3 py-1.5 backdrop-blur-sm ${
        isPetrol
          ? 'border-[#F6F2EA]/35 bg-[#F6F2EA]/10'
          : 'border-white/70 dark:border-white/10 bg-[#F6F2EA]/84 dark:bg-[#102826]/82'
      } ${className}`}
    >
      <NNMonogram className="w-7 h-4 shrink-0" surface={surface} />
      <div
        className={`border-l pl-3 text-[10px] font-display font-bold tracking-[0.14em] uppercase leading-tight ${
          isPetrol
            ? 'border-[#F6F2EA]/30'
            : 'border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25'
        }`}
      >
        <div className={isPetrol ? 'text-[#F6F2EA]' : 'text-[#0C1F1E] dark:text-[#E6EFEC]'}>
          Nervy Noise Press
        </div>
        <div className={isPetrol ? 'text-[#C9A24B]' : 'text-[#07524C] dark:text-[#C9A24B]'}>
          {issueNumber ? `Issue ${String(issueNumber).padStart(2, '0')} · Lagos` : 'Lagos · Independent'}
        </div>
      </div>
    </div>
  );
}

/**
 * Selective Echo Rule — petrol on paper covers, red on petrol pages.
 */
export function EchoRule({
  label,
  surface = 'paper',
}: {
  label?: string;
  surface?: 'paper' | 'petrol';
}) {
  const prefersReduced = useReducedMotion();
  const isPetrol = surface === 'petrol';

  if (prefersReduced) {
    return (
      <div className="relative py-2">
        <div
          className={
            isPetrol
              ? 'border-t-2 border-[#DC3322]'
              : 'border-t border-[#C9D5D1] dark:border-[#1F3B38]'
          }
        />
        <div
          className={`mt-[3px] ml-4 ${
            isPetrol
              ? 'border-t border-[#C9A24B]/60'
              : 'border-t-2 border-[#C9A24B]/70 dark:border-[#C9A24B]/55'
          }`}
        />
        {label && (
          <span
            className={`mt-2 inline-flex items-center gap-2 text-[11px] font-display font-semibold tracking-[0.14em] uppercase ${
              isPetrol ? 'text-[#C9A24B]' : 'text-[#07524C] dark:text-[#C9A24B]'
            }`}
          >
            <span aria-hidden="true" className="inline-block w-5 h-[2px] rounded-full bg-[#C9A24B] shrink-0" />
            <span>{label}</span>
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative py-2 overflow-hidden">
      <motion.div
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
        style={{ originX: 0 }}
        className={
          isPetrol
            ? 'border-t-2 border-[#DC3322]'
            : 'border-t border-[#C9D5D1] dark:border-[#1F3B38]'
        }
      />
      <motion.div
        initial={{ scaleX: 0, opacity: 0 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.42, delay: 0.08, ease: EDITORIAL_EASE }}
        style={{ originX: 0 }}
        className={`mt-[3px] ml-4 ${
          isPetrol
            ? 'border-t border-[#C9A24B]/60'
            : 'border-t-2 border-[#C9A24B]/70 dark:border-[#C9A24B]/55'
        }`}
      />
      {label && (
        <span
          className={`mt-2 inline-flex items-center gap-2 text-[11px] font-display font-semibold tracking-[0.14em] uppercase ${
            isPetrol ? 'text-[#C9A24B]' : 'text-[#07524C] dark:text-[#C9A24B]'
          }`}
        >
          <span aria-hidden="true" className="inline-block w-5 h-[2px] rounded-full bg-[#C9A24B] shrink-0" />
          <span>{label}</span>
        </span>
      )}
    </div>
  );
}
