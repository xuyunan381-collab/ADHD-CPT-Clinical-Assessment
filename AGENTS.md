# ADHD Clinical Assessment Platform (V5.0 Archive)

## Objective Reality (Current State)
- **Status**: V5.0 Advanced Features & Sync Architecture Completed.
- **Role**: A professional tool for clinicians to manage ADHD assessments and patient data.
- **Design Language**: Swiss-influenced, high-contrast, clinical aesthetic. Clean workspace layouts with sidebars, advanced cohort analytics, data gridding. Primary Color: `#1A365D` (Navy), accents `#2B6CB0`.
- **Core Architecture**: React 18 SPA + Vite + Tailwind CSS. Recharts.

### Implemented Modules
1. **Clinical Workspace**: Left sidebar and modular workspace (`CohortAnalytics`, `PatientRegistry`, `PatientDetailView`, `AdminDashboard`).
2. **Cloud Sync & Registry**: Advanced Grid, offline-to-cloud sync protocol with simulated conflict resolution, timestamp-based manual sync, and "Last Synced" visualization.
3. **Assessment Engine**: Persistent Candidate Information Banner clearly displaying subject identity (Name/ID + Clinician) during all test phases. Scales: ASRS v1.1, WURS-25, SNAP-IV-26, Vanderbilt, BRIEF.
4. **Admin Dashboard & Audit**: 21 CFR Part 11 compliant event logging, clinical modifications approval flows, and CSV audit export.
5. **System Diagnostics**: Hardware/Audio/C# Engine/Cloud DB simulation.
6. **CPT Testing Paradigm**: Sub-millisecond precise integrated visual/auditory arrays.
7. **Report Analytics**: Professional SDT profiling.

## Rules for AI Agent (Phase 6 & Beyond)
- **Source of Truth**: Any change to scale questions or scoring MUST be made in `/src/data/clinicalScales.ts`.
- **UI Guidelines**: 
  - Never add cartoonish UI; stick strictly to the high-end medical software grading (Epic, Verily style).
  - Use full-bleed layouts where appropriate for medical chart reviews.
