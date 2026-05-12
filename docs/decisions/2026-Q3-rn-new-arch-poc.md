# RN New Architecture (Fabric) POC Decision

**Status:** PENDING POC — scheduled Q4 2026 S1
**Trigger:** M-BL-3 post-PHASE_11 backlog

## What to test
- Enable newArchEnabled = true in android/gradle.properties + ios/Podfile
- Measure: cold start delta, JS thread block time, memory footprint
- Run on 1 week TestFlight beta

## Decision criteria
Accept: cold start ≤ 1.5s, memory ≤ 120MB, no production crash in 1 week beta
Reject: any production crash spike > current baseline, or cold start regression

## Risk
- freerasp-react-native new arch compat must be verified
- expo-hardware-dpop new arch compat must be verified
- Requires native rebuild (EAS build)
