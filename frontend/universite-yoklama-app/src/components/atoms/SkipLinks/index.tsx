// ═══════════════════════════════════════════════════════════════════════════════
// SKIP LINKS COMPONENT
// Accessibility: Allows keyboard users to skip repetitive navigation
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils/cn';

interface SkipLink {
  id: string;
  label: string;
}

const defaultSkipLinks: SkipLink[] = [
  { id: 'main-content', label: 'Ana içeriğe geç' },
  { id: 'main-navigation', label: 'Ana menüye geç' },
];

interface SkipLinksProps {
  links?: SkipLink[];
  className?: string;
}

export function SkipLinks({ links = defaultSkipLinks, className }: SkipLinksProps) {
  const [isFocused, setIsFocused] = useState(false);

  const handleFocus = () => setIsFocused(true);
  const handleBlur = () => setIsFocused(false);

  return (
    <div
      className={cn(
        'fixed top-0 left-0 z-[9999] p-2',
        className
      )}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <AnimatePresence>
        {links.map((link, index) => (
          <motion.a
            key={link.id}
            href={`#${link.id}`}
            initial={{ y: -100, opacity: 0 }}
            animate={{
              y: isFocused ? 0 : -100,
              opacity: isFocused ? 1 : 0
            }}
            exit={{ y: -100, opacity: 0 }}
            transition={{
              delay: index * 0.05,
              duration: 0.2,
              ease: 'easeOut'
            }}
            className={cn(
              'block px-4 py-2 mb-1',
              'bg-mtu-navy-600 text-white',
              'rounded-lg shadow-lg',
              'font-medium text-sm',
              'focus:outline-none focus:ring-2 focus:ring-mtu-gold-500 focus:ring-offset-2',
              'sr-only focus:not-sr-only',
              'transition-colors hover:bg-mtu-navy-700'
            )}
            onClick={(e) => {
  
              const target = document.getElementById(link.id);
              if (target) {
                e.preventDefault();
                target.focus();
                target.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          >
            {link.label}
          </motion.a>
        ))}
      </AnimatePresence>
    </div>
  );
}

export default SkipLinks;
