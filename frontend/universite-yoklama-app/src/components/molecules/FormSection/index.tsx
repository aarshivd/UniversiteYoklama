'use client';

import React, { useState, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';

export interface FormSectionProps {
  readonly title: string;
  readonly description?: string;
  readonly icon?: React.ReactNode;
  readonly children: React.ReactNode;
  readonly collapsible?: boolean;
  readonly defaultExpanded?: boolean;
  readonly className?: string;
  readonly id?: string;
}

export function FormSection({
  title,
  description,
  icon,
  children,
  collapsible = false,
  defaultExpanded = true,
  className,
  id,
}: Readonly<FormSectionProps>) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const generatedId = useId();
  const sectionId = id || generatedId;
  const contentId = `${sectionId}-content`;
  const headerId = `${sectionId}-header`;

  const headerContent = (
    <>
      <div className="flex items-center gap-3 flex-1 text-left">
        {icon && (
          <div className="shrink-0 text-mtu-turquoise-500" aria-hidden="true">
            {icon}
          </div>
        )}
        <div>
          <h3 className="text-base font-semibold text-mtu-navy-900 dark:text-white">
            {title}
          </h3>
          {description && (
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5 font-normal">
              {description}
            </p>
          )}
        </div>
      </div>
      {collapsible && (
        <motion.div
          animate={{ rotate: isExpanded ? 0 : -90 }}
          transition={{ duration: 0.2 }}
          className="shrink-0 ml-2"
          aria-hidden="true"
        >
          <Icon icon={ChevronDown} size="md" color="gray" />
        </motion.div>
      )}
    </>
  );

  return (
    <div className={cn(
      'rounded-xl border border-mtu-gray-200 dark:border-mtu-navy-700',
      'bg-white dark:bg-mtu-navy-900',
      'overflow-hidden',
      className
    )}>
      {/* Header */}
      {collapsible ? (
        <Button
          variant="ghost"
          size="lg"
          fullWidth
          ripple={false}
          id={headerId}
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          aria-controls={contentId}
          className={cn(
            'justify-between px-6 py-4 h-auto rounded-none',
            'hover:bg-mtu-gray-50 dark:hover:bg-mtu-navy-800/50',
            'focus:ring-inset',
            isExpanded && 'border-b border-mtu-gray-200 dark:border-mtu-navy-800'
          )}
        >
          {headerContent}
        </Button>
      ) : (
        <div
          id={headerId}
          className={cn(
            'px-6 py-4',
            'border-b border-mtu-gray-200 dark:border-mtu-navy-800',
            'flex items-center justify-between'
          )}
        >
          {headerContent}
        </div>
      )}

      {/* Content */}
      <AnimatePresence initial={false}>
        {(!collapsible || isExpanded) && (
          <motion.div
            id={contentId}
            role={collapsible ? 'region' : undefined}
            aria-labelledby={collapsible ? headerId : undefined}
            initial={collapsible ? { height: 0, opacity: 0 } : false}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="p-6 space-y-4">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default FormSection;
