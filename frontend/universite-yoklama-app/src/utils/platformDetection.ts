
import { getStoredCapabilities } from './credentialCapabilities';

export type ClientPlatform = 'web' | 'mobileweb';

export type DevicePlatform = 'Web' | 'MobileWeb' | 'Mobile';


export function detectClientPlatform(): ClientPlatform {
  if (typeof navigator === 'undefined') return 'web';

  const ua = navigator.userAgent || '';
  const mobileUaRegex = /Mobile|Android|iPhone|iPad|iPod|webOS|Opera Mini|BlackBerry|IEMobile|Windows Phone/i;

  if (mobileUaRegex.test(ua)) return 'mobileweb';

  const isIpadOS =
    /Macintosh/.test(ua) &&
    typeof navigator.maxTouchPoints === 'number' &&
    navigator.maxTouchPoints > 1;

  if (isIpadOS) return 'mobileweb';

  return 'web';
}


export function getPlatformDisplayName(platform: DevicePlatform | string | null | undefined): string {
  switch (platform) {
    case 'Web':
      return 'Masaüstü Tarayıcı';
    case 'MobileWeb':
      return 'Mobil Tarayıcı';
    case 'Mobile':
      return 'Mobil Uygulama';
    default:
      return 'Bilinmiyor';
  }
}


export function getPlatformBadgeClasses(platform: DevicePlatform | string | null | undefined): string {
  switch (platform) {
    case 'Web':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200 dark:border-blue-700';
    case 'MobileWeb':
      return 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300 border border-teal-200 dark:border-teal-700';
    case 'Mobile':
      return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 border border-orange-200 dark:border-orange-700';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700';
  }
}


export function isMobileBrowser(): boolean {
  return detectClientPlatform() === 'mobileweb';
}



function asciiHeaderValue(s: string | undefined | null): string | null {
  if (!s) return null;
  const cleaned = s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/[^\x20-\x7E]/g, '_')
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}

interface UserAgentDataLike {
  brands?: Array<{ brand: string; version: string }>;
  mobile?: boolean;
  platform?: string;
  getHighEntropyValues?: (keys: string[]) => Promise<{
    platform?: string;
    platformVersion?: string;
    model?: string;
    architecture?: string;
  }>;
}


export async function getDeviceTelemetryHeaders(): Promise<Record<string, string>> {
  if (typeof navigator === 'undefined') return {};

  const headers: Record<string, string> = {};
  const ua = navigator.userAgent || '';

  let brand: string | null = null;
  let osName: string | null = null;
  let osVersion: string | null = null;
  let model: string | null = null;

  const uaData = (navigator as unknown as { userAgentData?: UserAgentDataLike }).userAgentData;
  if (uaData?.getHighEntropyValues) {
    try {
      const high = await uaData.getHighEntropyValues(['platform', 'platformVersion', 'model']);
      osName = high.platform ?? null;
      osVersion = high.platformVersion ?? null;
      model = high.model && high.model.length > 0 ? high.model : null;
    } catch {
    }
    if (uaData.brands && uaData.brands.length > 0) {
      const realBrand = uaData.brands.find(b => !/Not.?A.?Brand/i.test(b.brand));
      if (realBrand) brand = realBrand.brand;
    }
  }

  if (!osName) {
    if (/Windows NT/.test(ua)) osName = 'Windows';
    else if (/Mac OS X/.test(ua)) osName = 'macOS';
    else if (/Android/.test(ua)) osName = 'Android';
    else if (/iPhone|iPad|iPod/.test(ua)) osName = 'iOS';
    else if (/Linux/.test(ua)) osName = 'Linux';
  }

  if (!brand) {
    if (/Edg\//.test(ua)) brand = 'Microsoft Edge';
    else if (/Chrome\//.test(ua)) brand = 'Google Chrome';
    else if (/Firefox\//.test(ua)) brand = 'Firefox';
    else if (/Safari\//.test(ua)) brand = 'Safari';
  }

  const safeBrand = asciiHeaderValue(brand);
  const safeModel = asciiHeaderValue(model);
  const safeOs = asciiHeaderValue(osVersion ? `${osName} ${osVersion}` : osName);

  if (safeBrand) headers['X-Device-Brand'] = safeBrand;
  if (safeModel) headers['X-Device-Model'] = safeModel;
  if (safeOs) headers['X-Device-OS'] = safeOs;

  const caps = getStoredCapabilities();
  if (caps) {
    headers['X-Device-Hardware-Backed'] = caps.isHardwareBacked ? 'true' : 'false';
    headers['X-Device-Security-Level'] = caps.securityLevel;
  } else {
    headers['X-Device-Hardware-Backed'] = 'true';
    if (osName === 'iOS' || osName === 'macOS') headers['X-Device-Security-Level'] = 'secure_enclave';
    else if (osName === 'Android') headers['X-Device-Security-Level'] = 'tee';
    else if (osName === 'Windows') headers['X-Device-Security-Level'] = 'tpm';
    else headers['X-Device-Security-Level'] = 'software';
  }

  return headers;
}

