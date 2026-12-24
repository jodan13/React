// Bundle the existing offline navigation flow with the same compiler as the app.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { rspack } = require('@rspack/core');
const root = path.resolve('build');
const manifest = fs.readdirSync(root, { recursive: true })
  .filter(file => /\.(html|js|css|svg|png|ico|json|woff2?)$/.test(file) && file !== 'service-worker.js')
  .map(file => ({
    url: '/' + file.split(path.sep).join('/'),
    revision: createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex'),
  }));
rspack({
  mode: 'production',
  target: 'webworker',
  entry: './src/service-worker.js',
  output: { path: root, filename: 'service-worker.js' },
  plugins: [new rspack.DefinePlugin({ 'self.__WB_MANIFEST': JSON.stringify(manifest) })],
}, (error, stats) => {
  if (error) throw error;
  if (stats.hasWarnings() || stats.hasErrors()) console.error(stats.toString('errors-warnings'));
  if (stats.hasErrors()) process.exitCode = 1;
});
