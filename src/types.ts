export enum Role {
  SUPER_ADMIN = 'SUPER_ADMIN',
  DOCTOR = 'DOCTOR',
}

export interface User {
  id: string;
  username: string;
  passwordHash: string; // PBKDF2 or SHA-256 hash
  salt?: string; // Salt for hashing
  role: Role;
  name: string;
  createdAt: number;
}

export interface Patient {
  id: string;
  mrn: string; // Medical Record Number (Encrypted at rest)
  name: string; // (Encrypted at rest)
  gender: 'M' | 'F' | 'O';
  dob: string; // (Encrypted at rest)
  createdAt: number;
  assignedDoctorId: string;
  updatedAt?: number; // Last updated timestamp
  syncedAt?: number;  // Last synchronized timestamp
  syncStatus?: 'synced' | 'pending' | 'conflict'; // UI helper state
  conflictSnapshot?: string; // JSON stringified cloud payload for manual resolution
}

export type ApprovalRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type ApprovalRequestType = 'ADD_PATIENT' | 'EDIT_PATIENT' | 'DELETE_PATIENT';

export interface ApprovalRequest {
  id: string;
  type: ApprovalRequestType;
  status: ApprovalRequestStatus;
  requestedBy: string; // Doctor ID
  requestedAt: number;
  patientData?: Partial<Patient>; // For add or edit
  targetPatientId?: string; // For edit or delete
  notes?: string;
  resolvedAt?: number;
  resolvedBy?: string; // Admin ID
}

export interface AuditLog {
  id: string;
  timestamp: number;
  userId: string;
  action: string;
  details: string;
  ipAddress?: string; // e.g. 'localhost' or actual IP if networked
  deviceInfo?: string; // e.g. UserAgent or Hardware ID
  beforeSnapshot?: string; // JSON stringified snapshot for 21 CFR Part 11
  afterSnapshot?: string;  // JSON stringified snapshot for 21 CFR Part 11
  previousHash?: string; // FDA 21 CFR Part 11 Chain integrity link
  currentHash?: string;  // Generated signature to prevent tampering
}

export interface CPTStageResult {
  hits: number;
  misses: number; // target but no response
  falseAlarms: number; // non-target but response
  correctRejections: number;
  reactionTimes: number[]; // Reaction times for hits and false alarms
}

export interface CPTTestResult {
  id: string;
  patientId: string;
  doctorId: string;
  timestamp: number;
  warmup: CPTStageResult;
  highDemand: CPTStageResult;
  lowDemand: CPTStageResult;
  cooldown: CPTStageResult;
  scores: TestScores;
  diagnosisSuggestion: string;
  validityWarning: string | null;
  isPracticeMode?: boolean;
}

export interface ScaleResult {
  id: string;
  patientId: string;
  doctorId: string;
  timestamp: number;
  scaleName: string; // e.g., 'ASRS v1.1', 'SNAP-IV'
  totalScore?: number;
  subScores?: Record<string, number>;
  responses: Record<string, number | string | boolean>;
  interpretation: string;
}

export interface TestScores {
  dPrime: number;
  beta: number;
  fsaq: number; // Full Scale Attention Quotient
  aaq: number;
  vaq: number;
  fsrcq: number; // Full Scale Response Control Quotient
  arcq: number;
  vrcq: number;
  prudence: number;
  vigilance: number;
  consistency: number;
  stamina: number;
  focus: number;
  speed: number;
}
