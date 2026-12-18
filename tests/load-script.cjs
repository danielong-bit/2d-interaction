// Load the standalone browser script without inheriting the root Vite package's ESM mode.
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { compileFunction } = require('node:vm');

module.exports = (name) => {
  const filename = resolve(__dirname, '../public/ghost-bridge', name);
  const moduleRecord = { exports: {} };
  compileFunction(readFileSync(filename, 'utf8'), ['module', 'globalThis'], { filename })(moduleRecord, {});
  return moduleRecord.exports;
};
