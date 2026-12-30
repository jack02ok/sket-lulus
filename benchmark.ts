import { performance } from "perf_hooks";

// Mocking Firestore functions for a simple benchmark of sequential vs batch latency
// But wait, it's better to benchmark the actual Firebase if we have a project.
// We don't have a configured Firebase project in the sandbox unless there's an emulator.
