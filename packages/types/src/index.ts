export type RegistrationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type UserRole = 'USER' | 'ADMIN';

export type NodeHealth =
  | 'HEALTHY'
  | 'DEGRADED'
  | 'SUSPECTED'
  | 'OFFLINE'
  | 'RECOVERING'
  | 'FENCED';

export type NodeType =
  | 'DATACENTER'
  | 'VPS'
  | 'SERVER'
  | 'PHONE'
  | 'BOOTSTRAP';

export type PermissionStatus = 'PENDING' | 'APPROVED' | 'REVOKED';

export type SafeNodeLevel = 0 | 1 | 2 | 3;

export interface ApiError {
  statusCode: number;
  message: string;
  error?: string;
}
