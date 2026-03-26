'use client';


import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  FileText,
  Users,
  BookOpen,
  Calendar,
  Loader2,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { useDebounce } from '@/hooks/useDebounce';
import { useClickOutside } from '@/hooks/useClickOutside';
import { useSearchShortcut } from '@/hooks/useKeyboardShortcut';

interface SearchResult {
  id: string;
  type: 'course' | 'student' | 'teacher' | 'session' | 'excuse';
  title: string;
  subtitle?: string;
  href: string;
}

const typeIcons = {
  course: BookOpen,
  student: Users,
  teacher: Users,
  session: Calendar,
  excuse: FileText,
};

const typeLabels = {
  course: 'Ders',
  student: 'Öğrenci',
  teacher: 'Öğretmen',
  session: 'Oturum',
  excuse: 'Mazeret',
};

export function HeaderSearch() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const debouncedQuery = useDebounce(query, 300);

  const containerRef = useClickOutside<HTMLDivElement>(() => {
  
    setIsOpen(false);
    setQuery('');
  });

  // Keyboard shortcut to open search
  useSearchShortcut(() => {
  
    setIsOpen(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  });

  // Search function (mock)
  const handleSearch = useCallback(async (searchQuery: string) => {
  
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setIsLoading(true);

    // Mock search - replace with actual API call
    await new Promise((resolve) => setTimeout(resolve, 500));

    const mockResults: SearchResult[] = [
      {
        id: '1',
        type: 'course' as const,
        title: 'Veri Yapıları',
        subtitle: 'BLM201',
        href: '/courses/1',
      },
      {
        id: '2',
        type: 'student' as const,
        title: 'Ahmet Yılmaz',
        subtitle: '2021123456',
        href: '/students/2',
      },
      {
        id: '3',
        type: 'session' as const,
        title: 'Algoritma Dersi',
        subtitle: '10.01.2024 09:00',
        href: '/sessions/3',
      },
    ].filter((r) => r.title.toLowerCase().includes(searchQuery.toLowerCase()));

    setResults(mockResults);
    setIsLoading(false);
  }, []);

  // Effect for debounced search
  useEffect(() => {
  
    if (debouncedQuery) {
      handleSearch(debouncedQuery);
    }
  }, [debouncedQuery, handleSearch]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
  
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && results[selectedIndex]) {
          navigate(results[selectedIndex].href);
          setIsOpen(false);
          setQuery('');
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setQuery('');
        break;
    }
  };

  return (
    <div ref={containerRef} className="relative flex-1 max-w-md">
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-mtu-navy-400 dark:text-mtu-gray-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
  
            setQuery(e.target.value);
            setIsOpen(true);
            setSelectedIndex(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Ara... (Ctrl+K)"
          className={cn(
            'w-full h-10 pl-10 pr-10 rounded-xl',
            'bg-white/70 backdrop-blur-sm dark:bg-white/5 dark:backdrop-blur-sm',
            'border border-mtu-navy-200/50 dark:border-white/10',
            'focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
            'text-sm text-mtu-navy-900 dark:text-white',
            'placeholder:text-mtu-gray-400',
            'transition-all duration-200'
          )}
        />

        {query && (
          <button
            onClick={() => {
  
              setQuery('');
              setResults([]);
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-mtu-gray-200 dark:hover:bg-white/10 transition-colors"
            aria-label="Temizle"
          >
            <X className="h-3 w-3 text-mtu-gray-400" />
          </button>
        )}
      </div>

      {/* Search Results Dropdown */}
      <AnimatePresence>
        {isOpen && query && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={cn(
              'absolute top-full left-0 right-0 mt-2 z-50',
              'bg-white/95 backdrop-blur-xl dark:bg-mtu-navy-800/95 dark:backdrop-blur-xl',
              'border border-mtu-navy-200/40 dark:border-white/10',
              'rounded-xl shadow-[0_20px_40px_rgba(38,47,89,0.12)] dark:shadow-[0_20px_40px_rgba(0,0,0,0.3)] overflow-hidden'
            )}
          >
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 text-mtu-turquoise-500 animate-spin" />
              </div>
            ) : results.length > 0 ? (
              <ul className="max-h-80 overflow-y-auto">
                {results.map((result, index) => {
  
                  const Icon = typeIcons[result.type];
                  return (
                    <li key={result.id}>
                      <button
                        onClick={() => {
  
                          navigate(result.href);
                          setIsOpen(false);
                          setQuery('');
                        }}
                        className={cn(
                          'w-full flex items-center gap-3 px-4 py-3',
                          'transition-colors duration-150',
                          index === selectedIndex
                            ? 'bg-mtu-turquoise-50 dark:bg-white/10'
                            : 'hover:bg-mtu-gray-50 dark:hover:bg-white/5'
                        )}
                      >
                        <div className="p-2 rounded-lg bg-mtu-gray-100 dark:bg-white/10">
                          <Icon className="h-4 w-4 text-mtu-gray-500 dark:text-mtu-gray-400" />
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">
                            {result.title}
                          </p>
                          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                            {typeLabels[result.type]} • {result.subtitle}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="py-8 text-center text-mtu-gray-500 dark:text-mtu-gray-400">
                <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Sonuç bulunamadı</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
