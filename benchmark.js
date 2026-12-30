async function simulateNetworkDelay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runBenchmark() {
  const NUM_DOCS = 1000;
  const LATENCY_PER_REQ = 50; // ms

  console.log(`Starting benchmark for ${NUM_DOCS} deletions...`);

  // 1. Current implementation: Promise.all with individual deletes
  // Wait time will be roughly equivalent to 1 request since they are run in parallel,
  // but browsers/node have connection limits. Let's simulate a connection pool limit of 100.

  const startTimeCurrent = performance.now();
  const poolLimit = 100;
  let activeCount = 0;
  let index = 0;

  await new Promise((resolve) => {
    function runNext() {
      if (index === NUM_DOCS && activeCount === 0) {
        resolve();
        return;
      }

      while (activeCount < poolLimit && index < NUM_DOCS) {
        activeCount++;
        index++;
        simulateNetworkDelay(LATENCY_PER_REQ).then(() => {
          activeCount--;
          runNext();
        });
      }
    }
    runNext();
  });

  const endTimeCurrent = performance.now();
  console.log(`Current (Promise.all): ${(endTimeCurrent - startTimeCurrent).toFixed(2)} ms`);

  // 2. Proposed implementation: chunked batch deletes (chunks of 500)
  const startTimeOptimized = performance.now();
  const CHUNK_SIZE = 500;
  const chunks = Math.ceil(NUM_DOCS / CHUNK_SIZE);

  for (let i = 0; i < chunks; i++) {
    // 1 network request per batch
    await simulateNetworkDelay(LATENCY_PER_REQ);
  }

  const endTimeOptimized = performance.now();
  console.log(`Optimized (Batch): ${(endTimeOptimized - startTimeOptimized).toFixed(2)} ms`);
  console.log(`Speedup: ${((endTimeCurrent - startTimeCurrent) / (endTimeOptimized - startTimeOptimized)).toFixed(2)}x`);
}

runBenchmark();
