// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE SUPERADMINS TYPES
// Types for SuperAdmin (Dean) management (AlfaAdmin)
// ═══════════════════════════════════════════════════════════════════════════════

export interface SuperAdminFilters {
  search: string;
  hasFaculty?: boolean;
}

export const defaultFilters: SuperAdminFilters = {
  search: '',
  hasFaculty: undefined,
};

export interface SuperAdminStats {
  total: number;
  active: number;
  withFaculty: number;
}
