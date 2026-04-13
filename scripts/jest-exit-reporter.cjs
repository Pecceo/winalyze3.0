const fs = require('node:fs');
const path = require('node:path');

const RUN_STATE_PATH = path.join(__dirname, '..', '.jest-run-state.json');

class JestExitReporter {
  onRunStart() {
    try {
      fs.rmSync(RUN_STATE_PATH, { force: true });
    } catch {
      // ignore cleanup failures
    }
  }

  onRunComplete(_contexts, results) {
    const success =
      results.numFailedTestSuites === 0 &&
      results.numFailedTests === 0 &&
      results.numRuntimeErrorTestSuites === 0 &&
      results.snapshot.failure === false &&
      results.wasInterrupted === false;

    try {
      fs.writeFileSync(
        RUN_STATE_PATH,
        JSON.stringify({
          success,
          numFailedTestSuites: results.numFailedTestSuites,
          numFailedTests: results.numFailedTests,
        }),
        'utf8',
      );
    } catch {
      // ignore reporter write failures; Jest will fall back to its native exit behavior
    }
  }
}

module.exports = JestExitReporter;
