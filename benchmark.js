const simulateDelay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function runSequential() {
    const start = performance.now();
    await simulateDelay(50);
    await simulateDelay(50);
    await simulateDelay(50);
    await simulateDelay(50);
    await simulateDelay(50);
    await simulateDelay(50);
    await simulateDelay(50);
    await simulateDelay(50);
    const end = performance.now();
    return end - start;
}

async function runParallel() {
    const start = performance.now();
    await Promise.all([
        simulateDelay(50),
        simulateDelay(50),
        simulateDelay(50),
        simulateDelay(50),
        simulateDelay(50),
        simulateDelay(50),
        simulateDelay(50),
        simulateDelay(50)
    ]);
    const end = performance.now();
    return end - start;
}

async function main() {
    console.log("Running baseline benchmark (Sequential vs Promise.all)...");
    const seqTime = await runSequential();
    const parTime = await runParallel();
    console.log(`Sequential Time: ${seqTime.toFixed(2)} ms`);
    console.log(`Parallel Time: ${parTime.toFixed(2)} ms`);
    console.log(`Improvement: ${(seqTime / parTime).toFixed(2)}x faster`);
}

main();
