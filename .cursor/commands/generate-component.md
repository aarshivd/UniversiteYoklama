# Generate React Component

Create a new React functional component following our project standards.

## Requirements
- TypeScript with proper interface definitions
- Tailwind CSS 4 styling with glassmorphism option
- Framer Motion animations for entry
- Accessibility compliant (ARIA labels, keyboard nav)
- i18n ready (no hardcoded Turkish text)

## Template Structure
```tsx
'use client';

import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';

interface ComponentNameProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'glass';
  ref?: React.Ref<HTMLDivElement>;
}

const variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export function ComponentName({ 
  children, 
  className,
  variant = 'default',
  ref 
}: ComponentNameProps) {
  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate="visible"
      variants={variants}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={cn(
        'rounded-xl p-6',
        variant === 'glass' && 'backdrop-blur-lg bg-white/10 border border-white/20',
        variant === 'default' && 'bg-white shadow-md',
        className
      )}
    >
      {children}
    </motion.div>
  );
}
```

## File Output
- ComponentName/index.tsx (main component)
- ComponentName/types.ts (interfaces if complex)