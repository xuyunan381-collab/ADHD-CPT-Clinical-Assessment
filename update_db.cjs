const fs = require('fs');

let content = fs.readFileSync('src/lib/db.ts', 'utf8');

// 1. Imports
content = content.replace(
  "import { User, Patient, AuditLog, CPTTestResult, Role, ApprovalRequest, ScaleResult } from '../types';",
  "import { User, Patient, AuditLog, CPTTestResult, Role, ApprovalRequest, ScaleResult } from '../types';\nimport { get, set } from 'idb-keyval';\nimport { CryptoUtils } from './encryption';"
);

// 2. LocalDB fields and init
const localDBStart = `export class LocalDB {
  private static cachedState: DBState | null = null;
  private static saveTimeout: ReturnType<typeof setTimeout> | null = null;`;

const newLocalDBStart = `export class LocalDB {
  private static cachedState: DBState | null = null;
  private static saveTimeout: ReturnType<typeof setTimeout> | null = null;
  private static logMutex = Promise.resolve();
  private static CLOUD_DB_KEY = 'iva2_cloud_db';
  private static cachedCloudPatients: Patient[] | null = null;

  static async init(): Promise<void> {
    const raw = await get(DB_KEY);
    if (!raw) {
      this.cachedState = defaultState;
    } else {
      try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        this.cachedState = this.runMigrations(parsed);
      } catch (e) {
        console.error("DB load error:", e);
        this.cachedState = defaultState;
      }
    }

    const rawCloud = await get(this.CLOUD_DB_KEY);
    if (!rawCloud) {
       const now = Date.now();
       const initialCloud = this.cachedState.patients.map(p => ({
         ...p,
         updatedAt: p.updatedAt || p.createdAt || now,
         syncedAt: p.updatedAt || p.createdAt || now
       }));
       this.cachedCloudPatients = initialCloud;
       await set(this.CLOUD_DB_KEY, initialCloud);
    } else {
       this.cachedCloudPatients = typeof rawCloud === 'string' ? JSON.parse(rawCloud) : rawCloud;
    }
  }`;

content = content.replace(localDBStart, newLocalDBStart);

// 3. runMigrations and getState
const migrationsRegex = /private static runMigrations[\s\S]*?return this\.cachedState;\n    }\n  }/;
const newMigrations = `private static runMigrations(state: any): DBState {
    let currentVersion = state.version || 0;
    let migrated = false;

    // Migration 0 -> 1: Initial versioning, ensure arrays exist
    if (currentVersion < 1) {
      if (!state.scaleResults) state.scaleResults = [];
      if (!state.requests) state.requests = [];
      state.version = 1;
      currentVersion = 1;
      migrated = true;
    }

    if (migrated) {
      this.saveState(state as DBState);
    }

    return state as DBState;
  }

  private static getState(): DBState {
    if (this.cachedState) return this.cachedState;
    return defaultState;
  }`;

content = content.replace(migrationsRegex, newMigrations);

// 4. saveState and importDB
const saveStateRegex = /private static saveState[\s\S]*?JSON\.stringify\(this\.cachedState\)\);\n  }/;
const newSaveState = `private static saveState(state: DBState) {
    this.cachedState = state;
    
    // Debounce the actual IndexedDB write to avoid stuttering
    if (this.saveTimeout) clearTimeout(this.saveTimeout);
    this.saveTimeout = setTimeout(() => {
      set(DB_KEY, this.cachedState).catch(console.error);
    }, 150);
  }

  // Centralized method to safely import backup and update memory cache
  static importDB(data: any) {
    this.cachedState = this.runMigrations(data);
    this.saveState(this.cachedState);
  }`;
content = content.replace(saveStateRegex, newSaveState);

// 5. Audit Hash logic
const auditHashRegex = /\/\/ FDA 21 CFR Part 11:[\s\S]*?this\.saveState\(state\);\n  }/;
const newAuditHash = `static async verifyAuditTrail(): Promise<{ valid: boolean; brokenAtIndex: number }> {
    const logs = this.getState().logs;
    if (logs.length === 0) return { valid: true, brokenAtIndex: -1 };

    for (let i = 0; i < logs.length; i++) {
      const log = logs[i];
      const expectedPrevHash = i === 0 ? 'GENESIS_BLOCK_000000000000' : logs[i - 1].currentHash;
      
      if (log.previousHash !== expectedPrevHash) {
        return { valid: false, brokenAtIndex: i };
      }

      const payloadToHash = (log.previousHash || '') + log.userId + log.action + log.details + log.timestamp;
      const expectedCurrentHash = await CryptoUtils.generateSecureLedgerHash(payloadToHash);

      if (log.currentHash !== expectedCurrentHash) {
        return { valid: false, brokenAtIndex: i };
      }
    }
    return { valid: true, brokenAtIndex: -1 };
  }

  static logAction(userId: string, action: string, details: string, beforeSnapshot?: any, afterSnapshot?: any) {
    this.logMutex = this.logMutex.then(async () => {
      const state = this.getState();
      const lastLog = state.logs.length > 0 ? state.logs[state.logs.length - 1] : null;
      const previousHash = lastLog?.currentHash || 'GENESIS_BLOCK_000000000000';
      const timestamp = Date.now();
      
      const payloadToHash = previousHash + userId + action + details + timestamp;
      const currentHash = await CryptoUtils.generateSecureLedgerHash(payloadToHash);

      const log: AuditLog = {
        id: crypto.randomUUID(),
        timestamp,
        userId,
        action,
        details,
        ipAddress: 'localhost', // Offline system
        deviceInfo: navigator.userAgent,
        beforeSnapshot: beforeSnapshot ? JSON.stringify(beforeSnapshot) : undefined,
        afterSnapshot: afterSnapshot ? JSON.stringify(afterSnapshot) : undefined,
        previousHash,
        currentHash
      };
      state.logs.push(log);
      this.saveState(state);
    });
  }`;
content = content.replace(auditHashRegex, newAuditHash);

// 6. Cloud patients
const cloudRegex = /private static CLOUD_DB_KEY = 'iva2_cloud_db';[\s\S]*?localStorage\.setItem\(this\.CLOUD_DB_KEY, JSON\.stringify\(patients\)\);\n  }/;
const newCloud = `static getCloudPatients(): Patient[] {
    return this.cachedCloudPatients || [];
  }

  static saveCloudPatients(patients: Patient[]) {
    this.cachedCloudPatients = patients;
    set(this.CLOUD_DB_KEY, patients).catch(console.error);
  }`;
content = content.replace(cloudRegex, newCloud);

// 7. exportDB
const exportRegex = /static exportDB\(\) {\n    return localStorage\.getItem\(DB_KEY\);\n  }/;
const newExport = `static async exportDB() {
    const data = await get(DB_KEY);
    return JSON.stringify(data);
  }`;
content = content.replace(exportRegex, newExport);

fs.writeFileSync('src/lib/db.ts', content, 'utf8');
console.log('db.ts updated successfully!');
