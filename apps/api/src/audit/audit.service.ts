import { Injectable } from '@nestjs/common';

export interface AuditEntry {
  actorId: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

/**
 * Audit log service.
 * Dev/test: in-memory ring buffer. Production: persists to AuditLog table
 * via Prisma (see prisma/schema.prisma). Every sensitive action must call log().
 */
@Injectable()
export class AuditService {
  private entries: AuditEntry[] = [];

  log(entry: Omit<AuditEntry, 'createdAt'>): AuditEntry {
    const full: AuditEntry = { ...entry, createdAt: new Date() };
    this.entries.push(full);
    if (this.entries.length > 10000) this.entries.shift();
    return full;
  }

  list(): AuditEntry[] {
    return [...this.entries];
  }
}
