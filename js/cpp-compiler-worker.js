import { compile } from '../vendor/browsercc/index.js';
import { ConsoleStdout, File, OpenFile, WASI } from '../vendor/wasi.js';

const outputLimit = 12000;

self.onmessage = async ({ data: { source, input } }) => {
  let diagnostics = '';
  let output = '';
  let decoder;
  try {
    const build = await compile({
      source,
      fileName: 'main.cpp',
      flags: ['-std=c++20', '-fno-exceptions', '-Wall', '-Wextra', '-fno-color-diagnostics', '-ferror-limit=12',
        '-Wl,--max-memory=33554432'],
    });
    diagnostics = build.compileOutput.slice(0, outputLimit);
    if (!build.module) {
      self.postMessage({ type: 'result', status: 'Ошибка компиляции', diagnostics, output });
      return;
    }

    self.postMessage({ type: 'running', diagnostics });
    decoder = new TextDecoder();
    const write = bytes => {
      const remaining = outputLimit - output.length;
      if (remaining <= 0) return;
      output += decoder.decode(bytes.subarray(0, remaining * 4), { stream: true }).slice(0, remaining);
    };
    const stdin = new OpenFile(new File(new TextEncoder().encode(input + '\n')));
    // Студенческая программа получает только стандартный ввод и вывод.
    const wasi = new WASI(['main'], [], [stdin, new ConsoleStdout(write), new ConsoleStdout(write)]);
    const program = await WebAssembly.instantiate(build.module, { wasi_snapshot_preview1: wasi.wasiImport });
    const exitCode = wasi.start(program);
    const status = exitCode ? 'Код завершения: ' + exitCode : 'Программа завершилась';
    self.postMessage({ type: 'result', status, diagnostics, output: (output + decoder.decode()).slice(0, outputLimit) });
  } catch (error) {
    const status = decoder ? 'Ошибка выполнения' : 'Не удалось запустить компилятор';
    self.postMessage({ type: 'result', status, diagnostics, output: (output + '\n' + error.message).trim().slice(0, outputLimit) });
  }
};
