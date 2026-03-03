'use client';

import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/atoms/Tooltip';
import type { NavSection, NavItem } from '@/utils/navigation';

interface SidebarNavProps {
  sections: NavSection[];
  isCollapsed: boolean;
}

export function SidebarNav({ sections, isCollapsed }: SidebarNavProps) {
  return (
    <nav className="flex-1 overflow-y-auto py-4 px-3 scrollbar-thin scrollbar-thumb-mtu-navy-300/20 dark:scrollbar-thumb-mtu-gray-500/20">
      {sections.map((section) => (
        <div key={section.id} className="mb-4">
          {/* Section Title */}
          {section.title && !isCollapsed && (
            <motion.h3
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-mtu-turquoise-700/70 dark:text-mtu-turquoise-400/50"
            >
              {section.title}
            </motion.h3>
          )}

          {/* Section Items */}
          <ul className="space-y-1">
            {section.items.map((item) => (
              <SidebarNavItem
                key={item.id}
                item={item}
                isCollapsed={isCollapsed}
              />
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

interface SidebarNavItemProps {
  item: NavItem;
  isCollapsed: boolean;
}

function SidebarNavItem({ item, isCollapsed }: SidebarNavItemProps) {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const Icon = item.icon;
  const hasChildren = item.children && item.children.length > 0;
  const isActive =
    location.pathname === item.href ||
    item.children?.some((child) => location.pathname === child.href);

  // If has children, render expandable
  if (hasChildren) {
    return (
      <li>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl',
            'transition-all duration-200',
            'hover:bg-mtu-navy-100/60 dark:hover:bg-white/10',
            isActive
              ? 'bg-mtu-turquoise-100/80 text-mtu-turquoise-700 border border-mtu-turquoise-300/50 shadow-[0_0_12px_rgba(18,167,205,0.1)] dark:bg-mtu-turquoise-500/20 dark:text-mtu-turquoise-300 dark:border-mtu-turquoise-400/25 dark:shadow-[0_0_12px_rgba(18,167,205,0.12)]'
              : 'text-mtu-navy-500 hover:text-mtu-navy-900 dark:text-mtu-gray-300 dark:hover:text-white'
          )}
        >
          <Icon className="h-5 w-5 flex-shrink-0" />

          <AnimatePresence>
            {!isCollapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                className="flex-1 text-sm font-medium whitespace-nowrap overflow-hidden text-left"
              >
                {item.label}
              </motion.span>
            )}
          </AnimatePresence>

          {!isCollapsed && (
            <ChevronDown
              className={cn(
                'h-4 w-4 transition-transform duration-200',
                isOpen && 'rotate-180'
              )}
            />
          )}
        </button>

        <AnimatePresence>
          {isOpen && !isCollapsed && (
            <motion.ul
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-1 ml-4 pl-4 border-l border-mtu-turquoise-300/40 dark:border-mtu-turquoise-500/20 space-y-1"
            >
              {item.children?.map((child) => (
                <SidebarNavItem
                  key={child.id}
                  item={child}
                  isCollapsed={isCollapsed}
                />
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </li>
    );
  }

  // Regular item - NavLink content
  const navLinkContent = (
    <NavLink
      to={item.href}
      className={({ isActive: active }) =>
        cn(
          'flex items-center gap-3 px-3 py-2.5 rounded-xl',
          'transition-all duration-200',
          'hover:bg-mtu-navy-100/60 dark:hover:bg-white/10',
          'group relative',
          active
            ? 'bg-mtu-turquoise-100/80 text-mtu-turquoise-700 border border-mtu-turquoise-300/50 shadow-[0_0_12px_rgba(18,167,205,0.1)] dark:bg-mtu-turquoise-500/20 dark:text-mtu-turquoise-300 dark:border-mtu-turquoise-400/25 dark:shadow-[0_0_12px_rgba(18,167,205,0.12)]'
            : 'text-mtu-navy-500 hover:text-mtu-navy-900 dark:text-mtu-gray-300 dark:hover:text-white'
        )
      }
    >
      {/* Active Indicator */}
      {isActive && (
        <motion.div
          layoutId="activeIndicator"
          className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-mtu-turquoise-500 dark:bg-mtu-turquoise-400 rounded-r-full"
        />
      )}

      <Icon className="h-5 w-5 shrink-0" />

      <AnimatePresence>
        {!isCollapsed && (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: 0 }}
            className="text-sm font-medium whitespace-nowrap overflow-hidden"
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Badge */}
      {item.badge && !isCollapsed && (
        <span className="ml-auto px-2 py-0.5 text-xs font-medium rounded-full bg-mtu-orange-500 text-white">
          {item.badge}
        </span>
      )}

      {/* New Indicator */}
      {item.isNew && !isCollapsed && (
        <span className="ml-auto px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-mtu-gold-500 text-mtu-navy-900">
          Yeni
        </span>
      )}
    </NavLink>
  );

  // Tooltip content for collapsed state
  const tooltipContent = (
    <span className="flex items-center gap-2">
      {item.label}
      {item.badge && (
        <span className="px-1.5 py-0.5 text-xs rounded-full bg-mtu-orange-500">
          {item.badge}
        </span>
      )}
    </span>
  );

  return (
    <li>
      {isCollapsed ? (
        <Tooltip content={tooltipContent} position="right" delay={100}>
          {navLinkContent}
        </Tooltip>
      ) : (
        navLinkContent
      )}
    </li>
  );
}
