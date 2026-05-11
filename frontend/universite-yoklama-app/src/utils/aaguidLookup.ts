
const AAGUID_MAP: Record<string, string> = {
  'fbfc3007-154e-4ecc-8c0b-6e020557d7bd': 'iCloud Keychain',
  'dd4ec289-e01d-41c9-bb89-70fa845d4bf2': 'iCloud Keychain (managed)',
  'bada5566-a7aa-401f-bd96-45619a55120d': '1Password',
  'ade8b2bf-c63a-4f36-9e1f-5c1c2cffe66e': 'Apple Passkey',

  '08987058-cadc-4b81-b6e1-30de50dcbe96': 'Windows Hello',
  '6028b017-b1d4-4c02-b4b3-afcdafc96bb2': 'Windows Hello',
  '9ddd1817-af5a-4672-a2b9-3e3dd95000a9': 'Windows Hello',

  'ea9b8d66-4d01-1d21-3ce4-b6b48cb575d4': 'Google Password Manager',

  '2fc0579f-8113-47ea-b116-bb5a8db9202a': 'YubiKey 5 NFC',
  'cb69481e-8ff7-4039-93ec-0a2729a154a8': 'YubiKey 5',
  'f8a011f3-8c0a-4d15-8006-17111f9edc7d': 'YubiKey 5',
  'b92c3f9a-c014-4056-887f-140a2501163b': 'Yubico Security Key',
  '149a2021-8ef6-4133-96b8-81f8d5b7f1f5': 'Yubico Security Key NFC',
  'f8a011f3-8c0a-4d15-8006-17111f9edc7d-': 'YubiKey 5C',
  '0bb43545-fd2c-4185-87dd-feb0b2916ace': 'YubiKey Bio',

  '8876631b-d4a0-427f-5773-0ec71c9e0279': 'Solo Secp256R1',
  '8c97a730-3f7b-41a6-87d6-1e9b62bda6f0': 'Solo 2',

  'd548826e-79b4-db40-a3d8-11116f7e8349': 'Bitwarden',
  '53414d53-554e-4700-0000-000000000000': 'Samsung Pass',
  '8836336a-f590-0921-301d-46427531eee6': 'Dashlane',

  'b93fd961-f2e6-462f-b122-82002247de78': 'Android Authenticator',
  '6028b017-b1d4-4c02-b4b3-afcdafc96bb2-': 'Android Keystore',

  '00000000-0000-0000-0000-000000000000': 'Bilinmeyen Authenticator',
};


export function lookupAaguid(aaGuid?: string | null): string | null {
  if (!aaGuid) return null;
  const normalized = aaGuid.toLowerCase().trim();
  return AAGUID_MAP[normalized] ?? null;
}

