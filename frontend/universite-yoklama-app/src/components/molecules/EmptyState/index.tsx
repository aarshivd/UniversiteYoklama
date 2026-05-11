'use client';

import React, { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

import { GlassCard } from '../GlassCard';
import { Button } from '../../atoms/Button';
import { Icon } from '../../atoms/Icon';

const emptyStateVariants = cva('', {
  variants: {
    size: {
      sm: 'p-6',
      md: 'p-8',
      lg: 'p-12',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

export interface EmptyStateProps extends VariantProps<typeof emptyStateVariants> {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  (
    {
      icon,
      title,
      description,
      action,
      secondaryAction,
      size,
      className,
      ...props
    },
    ref
  ) => {
    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        className={cn('w-full', className)}
        {...props}
      >
        <GlassCard
          variant="default"
          padding="lg"
          className={cn('text-center', emptyStateVariants({ size }))}
        >
          {icon && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="mb-4 flex justify-center"
            >
              <div className="rounded-full bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/10 p-4">
                <Icon icon={icon} size="xl" className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
            </motion.div>
          )}

          <motion.h3
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl font-semibold text-mtu-navy-900 dark:text-white mb-2"
          >
            {title}
          </motion.h3>

          {description && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400 mb-6 max-w-md mx-auto"
            >
              {description}
            </motion.p>
          )}

          {(action || secondaryAction) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex items-center justify-center gap-3"
            >
              {action && (
                <Button variant="primary" size="md" onClick={action.onClick}>
                  {action.label}
                </Button>
              )}
              {secondaryAction && (
                <Button variant="outline" size="md" onClick={secondaryAction.onClick}>
                  {secondaryAction.label}
                </Button>
              )}
            </motion.div>
          )}
        </GlassCard>
      </motion.div>
    );
  }
);

EmptyState.displayName = 'EmptyState';

export default EmptyState;

