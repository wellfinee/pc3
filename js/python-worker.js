import { ConsoleStdout, Directory, File, OpenFile, PreopenDirectory, WASI, wasi as api } from '../vendor/wasi.js';

const encoder = new TextEncoder();
const outputLimit = 12000;
const fileLimit = 1024 * 1024;

function captureStream() {
  const decoder = new TextDecoder();
  let value = '';
  return {
    descriptor: new ConsoleStdout(bytes => {
      const remaining = outputLimit - value.length;
      if (remaining > 0) {
        value += decoder.decode(bytes.subarray(0, remaining * 4), { stream: true }).slice(0, remaining);
      }
    }),
    finish: () => (value + decoder.decode()).slice(0, outputLimit),
  };
}

async function loadAsset(file) {
  const response = await fetch(new URL('../vendor/python/' + file, import.meta.url));
  if (!response.ok) throw new Error('Не удалось загрузить ' + file + '.');
  return response.arrayBuffer();
}

function limitFileWrites(runtime) {
  const imports = runtime.wasiImport;
  let written = 0;
  const fdWrite = imports.fd_write;
  const fdPwrite = imports.fd_pwrite;
  const fdSetSize = imports.fd_filestat_set_size;
  const fdAllocate = imports.fd_allocate;

  function allowed(fd, iovs, count, offset) {
    if (fd <= 2) return true;
    const memory = new DataView(runtime.inst.exports.memory.buffer);
    let size = 0;
    for (let index = 0; index < count; index++) size += memory.getUint32(iovs + index * 8 + 4, true);
    if (written + size > fileLimit || offset + BigInt(size) > BigInt(fileLimit)) return false;
    written += size;
    return true;
  }

  imports.fd_write = (fd, iovs, count, result) => allowed(fd, iovs, count, runtime.fds[fd]?.file_pos ?? 0n)
    ? fdWrite(fd, iovs, count, result) : api.ERRNO_FBIG;
  imports.fd_pwrite = (fd, iovs, count, offset, result) => allowed(fd, iovs, count, offset)
    ? fdPwrite(fd, iovs, count, offset, result) : api.ERRNO_FBIG;
  imports.fd_filestat_set_size = (fd, size) => size <= BigInt(fileLimit) ? fdSetSize(fd, size) : api.ERRNO_FBIG;
  imports.fd_allocate = (fd, offset, size) => offset + size <= BigInt(fileLimit) ? fdAllocate(fd, offset, size) : api.ERRNO_FBIG;
}

self.onmessage = async ({ data: { source, input } }) => {
  const stdout = captureStream();
  const stderr = captureStream();
  try {
    const [wasm, library] = await Promise.all([loadAsset('python.wasm'), loadAsset('python311.zip')]);
    const lib = new Directory([['python311.zip', new File(library, { readonly: true })]]);
    const scratch = new PreopenDirectory('/', new Map([
      ['lib', lib],
      ['main.py', new File(encoder.encode(source), { readonly: true })],
    ]));
    const stdin = new OpenFile(new File(encoder.encode(input && !input.endsWith('\n') ? input + '\n' : input)));
    const runtime = new WASI(['python', '-S', '-B', '/main.py'], ['PYTHONHOME=/', 'PYTHONUTF8=1'],
      [stdin, stdout.descriptor, stderr.descriptor, scratch]);
    limitFileWrites(runtime);
    const { instance } = await WebAssembly.instantiate(wasm, { wasi_snapshot_preview1: runtime.wasiImport });
    self.postMessage({ type: 'running', diagnostics: '' });
    const exitCode = runtime.start(instance);
    self.postMessage({
      type: 'result',
      status: exitCode ? 'Ошибка выполнения' : 'Программа завершилась',
      output: stdout.finish(),
      diagnostics: stderr.finish(),
    });
  } catch (error) {
    self.postMessage({
      type: 'result',
      status: 'Ошибка запуска Python',
      output: stdout.finish(),
      diagnostics: (stderr.finish() + '\n' + error.message).trim().slice(0, outputLimit),
    });
  }
};
