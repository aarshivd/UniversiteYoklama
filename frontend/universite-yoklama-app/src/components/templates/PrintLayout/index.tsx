'use client';


import { Outlet } from 'react-router-dom';
import { APP_CONFIG } from '@/utils/constants';

export function PrintLayout() {
  return (
    <div className="min-h-screen bg-white p-8 print:p-0">
      {/* Print Header */}
      <header className="mb-8 pb-4 border-b-2 border-mtu-navy-900 print:break-inside-avoid">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img
              src="/mtu-logo.png"
              alt={APP_CONFIG.UNIVERSITY_NAME}
              className="h-16"
            />
            <div>
              <h1 className="text-xl font-bold text-mtu-navy-900">
                {APP_CONFIG.UNIVERSITY_NAME}
              </h1>
              <p className="text-sm text-mtu-gray-600">{APP_CONFIG.APP_NAME}</p>
            </div>
          </div>
          <div className="text-right text-sm text-mtu-gray-500">
            <p>{new Date().toLocaleDateString('tr-TR')}</p>
            <p>{new Date().toLocaleTimeString('tr-TR')}</p>
          </div>
        </div>
      </header>

      {/* Content */}
      <main>
        <Outlet />
      </main>

      {/* Print Footer */}
      <footer className="mt-8 pt-4 border-t border-mtu-gray-200 print:fixed print:bottom-0 print:left-0 print:right-0 print:bg-white">
        <p className="text-center text-xs text-mtu-gray-400">
          Bu belge {APP_CONFIG.APP_NAME} tarafından oluşturulmuştur. ©{' '}
          {APP_CONFIG.COPYRIGHT_YEAR} {APP_CONFIG.UNIVERSITY_NAME}
        </p>
      </footer>
    </div>
  );
}
