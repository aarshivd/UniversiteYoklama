# Battery Optimization Plan

**Status:** PENDING Q4 2026 S2
**Tools:** Flipper + Hermes profiler + Sentry Performance

## Targets
- Background NetInfo polling: reduce from continuous to 30s interval
- DPoP key operations: profile with Hermes — expect <5ms per sign
- Offline queue flush: already 30s interval (DeviceConstants.OfflineQueueFlushInterval)

## Profiling procedure
1. Flipper → Android Profiler → CPU usage during attendance submit
2. Hermes Profiler (via Flipper) → JS thread time per frame
3. Sentry Performance → measure transaction durations for login + attendance flows
