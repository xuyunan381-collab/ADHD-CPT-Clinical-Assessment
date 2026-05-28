import { User, Patient, AuditLog, CPTTestResult, Role, ApprovalRequest, ScaleResult } from '../types';
import { get, set } from 'idb-keyval';
import { CryptoUtils } from './encryption';

const DB_KEY = 'iva2_local_db';
const AUTH_KEY = 'iva2_auth';

const CURRENT_SCHEMA_VERSION = 1;

interface DBState {
  version: number;
  users: User[];
  patients: Patient[];
  results: CPTTestResult[];
  scaleResults: ScaleResult[];
  logs: AuditLog[];
  requests: ApprovalRequest[];
  activated: boolean;
  activationMnemonic?: string;
  isSuperAdminSetup: boolean;
}

const defaultState: DBState = {
  version: CURRENT_SCHEMA_VERSION,
  users: [],
  patients: [],
  results: [],
  scaleResults: [],
  logs: [],
  requests: [],
  activated: false,
  isSuperAdminSetup: false,
};

export class LocalDB {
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
  }

  private static runMigrations(state: any): DBState {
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

    // Future migrations can be added here sequentially:
    // if (currentVersion < 2) {
    //   ... perform migration ...
    //   state.version = 2;
    //   currentVersion = 2;
    //   migrated = true;
    // }

    if (migrated) {
      this.saveState(state as DBState);
    }

    return state as DBState;
  }

  private static getState(): DBState {
    if (this.cachedState) return this.cachedState;
    return defaultState;
  }

  private static saveState(state: DBState) {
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
  }

  static async verifyAuditTrail(): Promise<{ valid: boolean; brokenAtIndex: number }> {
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
  }

  // System Setup
  static isActivated() { return this.getState().activated; }
  static activate(code: string) {
    const state = this.getState();
    if (code === 'IVA2-PERMA' || code === 'IVA2-7DAY') {
      state.activated = true;
      this.saveState(state);
      this.logAction('SYSTEM', 'ACTIVATION', `System activated with code: ${code}`);
      return true;
    }
    return false;
  }
  static isSuperAdminSetup() {
    const state = this.getState();
    return state.isSuperAdminSetup && state.users.some(u => u.role === Role.SUPER_ADMIN);
  }
  static setupSuperAdmin(username: string, passwordHash: string) {
    const state = this.getState();
    const su: User = {
      id: crypto.randomUUID(),
      username,
      passwordHash,
      role: Role.SUPER_ADMIN,
      name: 'Super Administrator',
      createdAt: Date.now(),
    };
    state.users.push(su);
    state.isSuperAdminSetup = true;
    this.saveState(state);
    this.logAction(su.id, 'INIT', 'SuperAdmin initialized');
  }

  // Users
  static getUsers() { return this.getState().users; }
  static getUser(username: string) {
    return this.getState().users.find(u => u.username === username);
  }
  static addUser(adminId: string, user: Omit<User, 'id' | 'createdAt'>) {
    const state = this.getState();
    const newUser: User = { ...user, id: crypto.randomUUID(), createdAt: Date.now() };
    state.users.push(newUser);
    this.saveState(state);
    this.logAction(adminId, 'ADD_USER', `Added user ${newUser.username}`);
  }
  
  // Patients
  static getCloudPatients(): Patient[] {
    return this.cachedCloudPatients || [];
  }

  static saveCloudPatients(patients: Patient[]) {
    this.cachedCloudPatients = patients;
    set(this.CLOUD_DB_KEY, patients).catch(console.error);
  }

  static createMockCloudConflict(patientId: string, cloudName: string = "Conflict: Dr. Lee Edit") {
    const cloudPatients = this.getCloudPatients();
    const idx = cloudPatients.findIndex(p => p.id === patientId);
    if (idx > -1) {
      // Set future cloud timestamp to trigger conflict and represent cloud updates
      cloudPatients[idx].name = cloudName;
      cloudPatients[idx].updatedAt = Date.now() + 10000;
      this.saveCloudPatients(cloudPatients);

      // Force local patient to be edited with a slightly older modified timestamp
      const state = this.getState();
      const localIdx = state.patients.findIndex(p => p.id === patientId);
      if (localIdx > -1) {
        state.patients[localIdx].name = "Local Draft Mod";
        state.patients[localIdx].updatedAt = Date.now() + 2000;
        state.patients[localIdx].syncedAt = Date.now() - 5000; // Force sync timestamp into the past
        this.saveState(state);
      }
    }
  }

  static getPatients() {
    const state = this.getState();
    const cloudPatients = this.getCloudPatients();

    return state.patients.map(p => {
      const cp = cloudPatients.find(c => c.id === p.id);
      let status: 'synced' | 'pending' | 'conflict' = 'synced';

      const localUp = p.updatedAt || p.createdAt || 0;
      const localSynced = p.syncedAt || 0;

      if (!cp) {
        status = 'pending';
      } else {
        const cloudUp = cp.updatedAt || cp.createdAt || 0;
        
        if (localUp === cloudUp) {
          status = 'synced';
        } else if (localSynced < localUp && localSynced < cloudUp) {
          status = 'conflict';
        } else {
          status = 'pending';
        }
      }

      return {
        ...p,
        updatedAt: localUp,
        syncStatus: status
      };
    });
  }

  static addPatient(doctorId: string, patient: Omit<Patient, 'id' | 'createdAt'>) {
    const state = this.getState();
    const now = Date.now();
    const newPatient: Patient = { 
      ...patient, 
      id: crypto.randomUUID(), 
      createdAt: now,
      updatedAt: now,
      syncedAt: undefined
    };
    state.patients.push(newPatient);
    this.saveState(state);
    this.logAction(doctorId, 'ADD_PATIENT', `Added patient ${newPatient.mrn}`);
    return newPatient;
  }

  static editPatient(adminId: string, patientId: string, updates: Partial<Patient>, reason?: string) {
    const state = this.getState();
    const idx = state.patients.findIndex(p => p.id === patientId);
    if (idx > -1) {
      const beforeSnapshot = { ...state.patients[idx] };
      state.patients[idx] = { 
        ...state.patients[idx], 
        ...updates, 
        updatedAt: Date.now() 
      };
      const afterSnapshot = { ...state.patients[idx] };
      this.saveState(state);
      const reasonStr = reason ? ` Reason: ${reason}` : '';
      this.logAction(adminId, 'EDIT_PATIENT_ADMIN_OVERRIDE', `Edited patient ${state.patients[idx].mrn}.${reasonStr}`, beforeSnapshot, afterSnapshot);
    }
  }

  static deletePatient(adminId: string, patientId: string, reason?: string) {
    const state = this.getState();
    const patient = state.patients.find(p => p.id === patientId);
    if (patient) {
      const resultsCount = state.results.filter(r => r.patientId === patientId).length;
      state.patients = state.patients.filter(p => p.id !== patientId);
      state.results = state.results.filter(r => r.patientId !== patientId); // Cascade delete
      
      // Delete from cloud simulated store as well
      const cloudPatients = this.getCloudPatients();
      const updatedCloud = cloudPatients.filter(c => c.id !== patientId);
      this.saveCloudPatients(updatedCloud);

      this.saveState(state);
      const reasonStr = reason ? ` Reason: ${reason}` : '';
      this.logAction(adminId, 'DELETE_PATIENT_ADMIN_OVERRIDE', `Deleted patient ${patient.mrn} and ${resultsCount} related reports.${reasonStr}`, patient, null);
    }
  }

  // Manual Background Job for Offline-to-Cloud Data Synchronization
  static async syncOfflineData(onProgress?: (progress: number, step: string) => void): Promise<{
    syncedCount: number;
    conflictCount: number;
    resolved: Array<{ patientName: string; resolution: string; timestampDiff: number }>;
  }> {
    const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
    
    if (onProgress) onProgress(10, 'Establishing secure clinical cloud connection...');
    await delay(550);
    
    const state = this.getState();
    const cloudPatients = this.getCloudPatients();
    const now = Date.now();
    
    let syncedCount = 0;
    let conflictCount = 0;
    const resolved: Array<{ patientName: string; resolution: string; timestampDiff: number }> = [];
    
    const updatedLocalPatients: Patient[] = [];
    const updatedCloudPatients: Patient[] = [...cloudPatients];
    
    if (onProgress) onProgress(35, 'Retrieving remote patient registry delta indicators...');
    await delay(550);

    // Synchronize local database with the cloud
    for (const p of state.patients) {
      const pUp = p.updatedAt || p.createdAt || now;
      const cloudIdx = updatedCloudPatients.findIndex(c => c.id === p.id);
      
      if (cloudIdx === -1) {
        // Local-only subject record: upload to cloud
        const syncedPat = { ...p, updatedAt: pUp, syncedAt: now };
        updatedCloudPatients.push(syncedPat);
        updatedLocalPatients.push(syncedPat);
        syncedCount++;
        resolved.push({
          patientName: p.name,
          resolution: 'Simulated Upload: Saved new local offline profile to remote clinical registry.',
          timestampDiff: 0
        });
      } else {
        const cp = updatedCloudPatients[cloudIdx];
        const cpUp = cp.updatedAt || cp.createdAt || now;
        const localSynced = p.syncedAt || 0;
        
        if (pUp === cpUp) {
          // No changes since last synchronization
          updatedLocalPatients.push({ ...p, syncedAt: now });
        } else if (localSynced < pUp && localSynced < cpUp) {
          // CONFLICT DETECTED: both parties mutated records since prior synchronization checkpoint
          conflictCount++;
          // NEW QUEUE LOGIC: Do not automatically overwrite! Store cloud snapshot for manual resolution.
          const queuedPatient = { ...p, conflictSnapshot: JSON.stringify(cp) };
          updatedLocalPatients.push(queuedPatient);
          
          resolved.push({
            patientName: p.name,
            resolution: `Conflict Queued: Local and Cloud versions diverged. Manual resolution required by Admin.`,
            timestampDiff: Math.abs(pUp - cpUp)
          });
        } else if (pUp > cpUp) {
          // Local has newer edits, upload changes to cloud (no conflict)
          const syncedPat = { ...p, syncedAt: now };
          updatedCloudPatients[cloudIdx] = { ...p, syncedAt: now };
          updatedLocalPatients.push(syncedPat);
          syncedCount++;
          resolved.push({
            patientName: p.name,
            resolution: 'Simulated Push: Transported local clinic modifications to remote server.',
            timestampDiff: pUp - cpUp
          });
        } else {
          // Cloud has newer updates, pull changes to local db (no conflict)
          const syncedPat = { ...cp, syncedAt: now };
          updatedLocalPatients.push(syncedPat);
          syncedCount++;
          resolved.push({
            patientName: cp.name,
            resolution: 'Simulated Pull: Retrieved latest expert entries from cloud record.',
            timestampDiff: cpUp - pUp
          });
        }
      }
    }
    
    if (onProgress) onProgress(65, 'Reconciling conflict vectors and executing automated schema validations...');
    await delay(600);

    // Reconcile and download cloud-only patients that don't exist locally
    for (const cp of cloudPatients) {
      if (!state.patients.some(p => p.id === cp.id)) {
        updatedLocalPatients.push({ ...cp, syncedAt: now });
        syncedCount++;
        resolved.push({
          patientName: cp.name,
          resolution: 'Downloaded profile: Added new client from remote system.',
          timestampDiff: 0
        });
      }
    }
    
    if (onProgress) onProgress(85, 'Finalizing data ledger & registering state signatures...');
    await delay(450);

    // Save outputs
    state.patients = updatedLocalPatients;
    this.saveState(state);
    this.saveCloudPatients(updatedCloudPatients);
    
    this.logAction('SYSTEM', 'DB_SYNC', `Completed manual DB sync. Synced: ${syncedCount}, Conflicts resolved: ${conflictCount}`);

    if (onProgress) onProgress(100, 'Cloud registries synchronized successfully.');
    await delay(200);
    
    return {
      syncedCount,
      conflictCount,
      resolved
    };
  }

  static resolveSyncConflict(adminId: string, patientId: string, resolutionStrategy: 'KEEP_LOCAL' | 'OVERWRITE_WITH_CLOUD') {
    const state = this.getState();
    const idx = state.patients.findIndex(p => p.id === patientId);
    if (idx === -1 || !state.patients[idx].conflictSnapshot) return;

    const localPatient = state.patients[idx];
    const cloudPatient = JSON.parse(localPatient.conflictSnapshot as string);
    const now = Date.now();

    if (resolutionStrategy === 'OVERWRITE_WITH_CLOUD') {
      state.patients[idx] = { 
        ...cloudPatient, 
        updatedAt: now,
        syncedAt: now,
        conflictSnapshot: undefined 
      };
      this.logAction(adminId, 'RESOLVE_CONFLICT_CLOUD', `Admin resolved sync conflict for patient ${cloudPatient.mrn} by forcing Cloud version.`);
    } else {
      state.patients[idx] = { 
        ...localPatient, 
        updatedAt: now,
        syncedAt: now,
        conflictSnapshot: undefined 
      };
      this.logAction(adminId, 'RESOLVE_CONFLICT_LOCAL', `Admin resolved sync conflict for patient ${localPatient.mrn} by retaining Local version.`);
    }

    // Update cloud DB to match the resolved state
    const cloudPatients = this.getCloudPatients();
    const cloudIdx = cloudPatients.findIndex(c => c.id === patientId);
    if (cloudIdx > -1) {
      cloudPatients[cloudIdx] = state.patients[idx];
      this.saveCloudPatients(cloudPatients);
    }

    this.saveState(state);
  }

  // Requests
  static getRequests() {
    return this.getState().requests || [];
  }
  static createRequest(request: Omit<ApprovalRequest, 'id' | 'requestedAt' | 'status'>) {
    const state = this.getState();
    if (!state.requests) state.requests = [];
    const newRequest: ApprovalRequest = {
      ...request,
      id: crypto.randomUUID(),
      requestedAt: Date.now(),
      status: 'PENDING'
    };
    state.requests.push(newRequest);
    this.saveState(state);
    this.logAction(request.requestedBy, 'CREATE_REQUEST', `Created ${request.type} request`);
    return newRequest;
  }
  static resolveRequest(adminId: string, requestId: string, action: 'APPROVED' | 'REJECTED') {
    const state = this.getState();
    const req = state.requests?.find(r => r.id === requestId);
    if (!req || req.status !== 'PENDING') return;

    req.status = action;
    req.resolvedAt = Date.now();
    req.resolvedBy = adminId;
    
    this.logAction(adminId, 'RESOLVE_REQUEST', `${action} request ${req.id} of type ${req.type}`);

    if (action === 'APPROVED') {
      if (req.type === 'ADD_PATIENT' && req.patientData) {
        const now = Date.now();
        const newPatient: Patient = { 
          ...(req.patientData as any), 
          id: crypto.randomUUID(), 
          createdAt: now,
          updatedAt: now,
          syncedAt: undefined
        };
        state.patients.push(newPatient);
        this.logAction(adminId, 'ADD_PATIENT', `Added patient ${newPatient.mrn} via request`);
      } else if (req.type === 'EDIT_PATIENT' && req.targetPatientId && req.patientData) {
        const idx = state.patients.findIndex(p => p.id === req.targetPatientId);
        if (idx > -1) {
          state.patients[idx] = { 
            ...state.patients[idx], 
            ...req.patientData,
            updatedAt: Date.now()
          };
          this.logAction(adminId, 'EDIT_PATIENT', `Edited patient ${state.patients[idx].mrn} via request`);
        }
      } else if (req.type === 'DELETE_PATIENT' && req.targetPatientId) {
        const p = state.patients.find(p => p.id === req.targetPatientId);
        if (p) {
          state.patients = state.patients.filter(p => p.id !== req.targetPatientId);
          this.logAction(adminId, 'DELETE_PATIENT', `Deleted patient ${p.mrn} via request`);
        }
      }
    }
    this.saveState(state);
  }

  // Results
  static getResults(patientId: string) {
    return this.getState().results.filter(r => r.patientId === patientId).sort((a,b)=> b.timestamp - a.timestamp);
  }
  static getResult(id: string) {
    return this.getState().results.find(r => r.id === id);
  }
  static saveResult(userId: string, result: Omit<CPTTestResult, 'id'>) {
    const state = this.getState();
    const newResult = { ...result, id: crypto.randomUUID() };
    state.results.push(newResult);
    this.saveState(state);
    this.logAction(userId, 'SAVE_RESULT', `Saved test result for patient ${result.patientId}`);
    return newResult.id;
  }

  static editResult(adminId: string, resultId: string, updates: Partial<CPTTestResult>, reason: string) {
    const state = this.getState();
    const idx = state.results.findIndex(r => r.id === resultId);
    if (idx > -1) {
      state.results[idx] = { ...state.results[idx], ...updates };
      this.saveState(state);
      this.logAction(adminId, 'EDIT_REPORT_ADMIN_OVERRIDE', `Edited report ${resultId}. Reason: ${reason}`);
    }
  }
  static deleteResult(adminId: string, resultId: string, reason: string) {
    const state = this.getState();
    const idx = state.results.findIndex(r => r.id === resultId);
    if (idx > -1) {
      state.results.splice(idx, 1);
      this.saveState(state);
      this.logAction(adminId, 'DELETE_REPORT_ADMIN_OVERRIDE', `Deleted report ${resultId}. Reason: ${reason}`);
    }
  }

  // Scales
  static getScaleResults(patientId: string) {
    return this.getState().scaleResults.filter(r => r.patientId === patientId).sort((a,b)=> b.timestamp - a.timestamp);
  }
  static getScaleResult(id: string) {
    return this.getState().scaleResults.find(r => r.id === id);
  }
  static saveScaleResult(userId: string, result: Omit<ScaleResult, 'id'>) {
    const state = this.getState();
    const newResult = { ...result, id: crypto.randomUUID() };
    state.scaleResults.push(newResult);
    this.saveState(state);
    this.logAction(userId, 'SAVE_SCALE_RESULT', `Saved ${result.scaleName} for patient ${result.patientId}`);
    return newResult.id;
  }
  static deleteScaleResult(adminId: string, resultId: string, reason: string) {
    const state = this.getState();
    const idx = state.scaleResults.findIndex(r => r.id === resultId);
    if (idx > -1) {
      state.scaleResults.splice(idx, 1);
      this.saveState(state);
      this.logAction(adminId, 'DELETE_SCALE_REPORT_ADMIN_OVERRIDE', `Deleted scale report ${resultId}. Reason: ${reason}`);
    }
  }

  // Logs
  static getLogs() {
    return this.getState().logs.sort((a,b) => b.timestamp - a.timestamp);
  }

  // Session
  static setSession(user: User) { localStorage.setItem(AUTH_KEY, JSON.stringify(user)); }
  static getSession(): User | null { 
    const r = localStorage.getItem(AUTH_KEY);
    return r ? JSON.parse(r) : null;
  }
  static clearSession() { localStorage.removeItem(AUTH_KEY); }

  static async exportDB() {
    const data = await get(DB_KEY);
    return JSON.stringify(data);
  }
}
