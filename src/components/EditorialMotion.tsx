import React, { createContext, useContext } from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * Editorial cubic-bezier curve: swift, crisp settle without bouncy overshoot.
 */
export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

const BIDIRECTIONAL_VIEWPORT = {
  once: false,
  amount: 0.06,
  margin: '-18px 0px -18px 0px',
} as const;

const EchoStaggerContext = createContext<{ mode: 'card' | 'group' | 'immediate' }>({
  mode: 'card',
});

function useEditorialReducedMotion(): boolean {
  const prefersReduced = useReducedMotion();
  const appReduced =
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-reduced-motion') === 'true';
  return Boolean(prefersReduced || appReduced);
}

export function EchoReveal({
  children,
  className = '',
  delay = 0,
  distance = 14,
  immediate = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  immediate?: boolean;
}) {
  const prefersReduced = useEditorialReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: distance }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, delay, ease: EDITORIAL_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: distance, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={BIDIRECTIONAL_VIEWPORT}
      transition={{ duration: 0.34, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Bidirectional scroll-triggered entrance/exit wrapper for standalone cards across editorial surfaces.
 */
export function ScrollCard({
  children,
  className = '',
  delay = 0,
  immediate = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
}) {
  const prefersReduced = useEditorialReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.988 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.34, delay, ease: EDITORIAL_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.975 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={BIDIRECTIONAL_VIEWPORT}
      transition={{ duration: 0.36, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export const EchoCard = ScrollCard;

export function EchoStagger({
  children,
  className = '',
  stagger = 0.045,
  immediate = false,
  groupReveal = false,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  immediate?: boolean;
  groupReveal?: boolean;
}) {
  const prefersReduced = useEditorialReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <EchoStaggerContext.Provider value={{ mode: 'immediate' }}>
        <motion.div
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: stagger,
              },
            },
          }}
          className={className}
        >
          {children}
        </motion.div>
      </EchoStaggerContext.Provider>
    );
  }

  if (groupReveal) {
    return (
      <EchoStaggerContext.Provider value={{ mode: 'group' }}>
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.05, margin: '-16px 0px -16px 0px' }}
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: stagger,
              },
            },
          }}
          className={className}
        >
          {children}
        </motion.div>
      </EchoStaggerContext.Provider>
    );
  }

  return (
    <EchoStaggerContext.Provider value={{ mode: 'card' }}>
      <div className={className}>{children}</div>
    </EchoStaggerContext.Provider>
  );
}

export function EchoItem({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useEditorialReducedMotion();
  const { mode } = useContext(EchoStaggerContext);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (mode === 'card') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.978 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={BIDIRECTIONAL_VIEWPORT}
        transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 16, scale: 0.982 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.34, ease: EDITORIAL_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PageTransition({
  children,
  routeKey,
  className = '',
}: {
  children: React.ReactNode;
  routeKey: string;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ChapterTurn({
  children,
  turnKey,
  className = '',
}: {
  children: React.ReactNode;
  turnKey: string | number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      key={turnKey}
      initial={{ opacity: 0, x: 10, y: 4 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: -8 }}
      transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function TabPanelTransition({
  children,
  tabKey,
  className = '',
}: {
  children: React.ReactNode;
  tabKey: string | number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      key={tabKey}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
