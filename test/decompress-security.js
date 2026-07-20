'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const pify = require('pify');
const decompress = require('decompress');

const fsP = pify(fs);
const entry = value => () => [Object.assign({
  mode: 0o644,
  mtime: new Date(),
  data: Buffer.from('test')
}, value)];

const rejects = promise => promise.then(
  () => Promise.reject(new Error('Expected extraction to be rejected')),
  error => assert(/Refusing/.test(error.message))
);

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'decompress-security-'));

Promise.resolve()
  .then(() => decompress(Buffer.alloc(0), path.join(root, 'safe'), {
    plugins: [entry({type: 'file', path: 'safe.txt'})]
  }))
  .then(() => fsP.readFile(path.join(root, 'safe', 'safe.txt'), 'utf8'))
  .then(contents => assert.strictEqual(contents, 'test'))
  .then(() => rejects(decompress(Buffer.alloc(0), path.join(root, 'symlink'), {
    plugins: [entry({type: 'symlink', path: 'escape', linkname: '..'})]
  })))
  .then(() => {
    const output = path.join(root, 'prefix');
    const sibling = path.join(root, 'prefix-sibling');
    fs.mkdirSync(output);
    fs.mkdirSync(sibling);
    fs.symlinkSync(sibling, path.join(output, 'trap'));
    return rejects(decompress(Buffer.alloc(0), output, {
      plugins: [entry({type: 'file', path: 'trap/pwned.txt'})]
    }));
  })
  .then(() => rejects(decompress(Buffer.alloc(0), path.join(root, 'hardlink'), {
    plugins: [entry({type: 'link', path: 'stolen', linkname: '../secret'})]
  })))
  .then(() => {
    const output = path.join(root, 'contiguous');
    const target = path.join(root, 'contiguous-target');
    fs.mkdirSync(output);
    fs.writeFileSync(target, 'original');
    fs.symlinkSync(target, path.join(output, 'payload'));
    return rejects(decompress(Buffer.alloc(0), output, {
      plugins: [entry({type: 'contiguous-file', path: 'payload', data: Buffer.from('owned')})]
    })).then(() => fsP.readFile(target, 'utf8'));
  })
  .then(contents => assert.strictEqual(contents, 'original'))
  .then(() => decompress(Buffer.alloc(0), path.join(root, 'modes'), {
    plugins: [entry({type: 'file', path: 'mode-test', mode: 0o4755})]
  }))
  .then(() => fsP.stat(path.join(root, 'modes', 'mode-test')))
  .then(stats => assert.strictEqual(stats.mode & 0o7000, 0))
  .then(() => console.log('decompress security regression tests passed'))
  .then(() => fsP.rm ? fsP.rm(root, {recursive: true, force: true}) : null)
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
