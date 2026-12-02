import { CPP_INPUT_LIMIT, CPP_SOURCE_LIMIT } from './config.js';
import { createWebPreview, renderWebPreview } from './web-preview.js';
import { renderPracticeExamples } from './practice-examples.js';

const cppStarter = '#include <iostream>\n\nint main() {\n    \n    return 0;\n}\n';
const webStarter = '<!doctype html>\n<html lang="ru">\n<head>\n    <meta charset="utf-8">\n    <title>Моя страница</title>\n    <style>\n\n    </style>\n</head>\n<body>\n\n</body>\n</html>\n';
const settings = {
  cpp: {
    filename: 'main.cpp', label: 'Код C++', starter: cppStarter,
    launch: 'Компиляция C++20…', worker: './cpp-compiler-worker.js',
  },
  python: {
    filename: 'main.py', label: 'Код Python', starter: '# Напишите решение здесь\n',
    launch: 'Запуск Python…', worker: './python-worker.js',
  },
  web: { filename: 'index.html', label: 'Код HTML и CSS', starter: webStarter },
};
const $ = id => document.getElementById(id);

export function createCodingWorkspace({ canInteract, onSave, onFinish }) {
  const tabs = $('coding-tasks');
  const editorMount = $('coding-editor');
  const fallback = $('coding-fallback');
  const input = $('coding-input');
  const output = $('coding-output');
  const status = $('coding-status');
  const start = $('coding-run');
  const stop = $('coding-stop');
  const finish = $('coding-finish-confirm');
  const preview = createWebPreview('Предпросмотр страницы');
  $('coding-preview-viewport').append(preview);
  fallback.maxLength = CPP_SOURCE_LIMIT;
  input.maxLength = CPP_INPUT_LIMIT;

  let open = false;
  let web = false;
  let config;
  let assignments = [];
  let files = [];
  let selected;
  let editor;
  let worker;
  let timeout;
  let autosave;
  let clipboard = '';
  let opening;

  const current = () => files.find(file => file.id === selected);
  const snapshot = () => ({ selected, files: files.map(file => ({ ...file })) });

  function saveSoon() {
    clearTimeout(autosave);
    autosave = setTimeout(() => {
      if (open) onSave(snapshot());
    }, 300);
  }

  function showOutput() {
    const file = current();
    output.textContent = [file.diagnostics, file.output].filter(Boolean).join('\n');
    status.textContent = file.status;
    editor?.diagnostics(file.diagnostics);
  }

  function changed(key, value) {
    const file = current();
    if (!open || !file || file[key] === value) return;
    Object.assign(file, { [key]: value, output: '', diagnostics: '', status: '' });
    if (!worker) showOutput();
    if (web) status.textContent = 'Код изменён. Обновите предпросмотр.';
    saveSoon();
  }

  function endRun() {
    clearTimeout(timeout);
    worker?.terminate();
    worker = undefined;
    start.disabled = false;
    stop.disabled = true;
  }

  function setTask(id) {
    endRun();
    finish.hidden = true;
    selected = id;
    const task = assignments.find(task => task.id === id);
    const file = current();
    $('coding-task-name').textContent = task.name;
    $('coding-instructions').replaceChildren(...task.instructions.map(instruction => {
      const item = document.createElement('li');
      item.textContent = instruction;
      return item;
    }));
    $('coding-examples').replaceChildren(...renderPracticeExamples(task.examples));
    for (const button of tabs.children) {
      const active = button.dataset.task === id;
      button.setAttribute('aria-pressed', String(active));
      button.classList.toggle('secondary', !active);
    }
    fallback.value = file.source;
    input.value = file.input;
    editor?.load(file.source);
    showOutput();
    if (web) renderWebPreview(preview, file.source);
  }

  function run() {
    if (!open || worker || !canInteract()) return;
    const file = current();
    if (web) {
      renderWebPreview(preview, file.source);
      file.status = 'Предпросмотр обновлён';
      status.textContent = file.status;
      saveSoon();
      return;
    }
    const { source, input: stdin } = file;
    output.textContent = '';
    status.textContent = config.launch;
    start.disabled = true;
    stop.disabled = false;
    let session;
    function complete(result) {
      if (session !== worker) return;
      endRun();
      if (file.source !== source || file.input !== stdin) {
        showOutput();
        status.textContent = 'Код или ввод изменились. Запустите ещё раз.';
        return;
      }
      Object.assign(file, {
        status: result.status,
        output: result.output ?? '',
        diagnostics: result.diagnostics ?? '',
      });
      showOutput();
      saveSoon();
    }
    try {
      session = new Worker(new URL(config.worker, import.meta.url), { type: 'module' });
      worker = session;
      timeout = setTimeout(() => complete({ status: 'Подготовка запуска заняла слишком много времени' }), 60000);
      session.onmessage = ({ data }) => {
        if (session !== worker) return;
        if (data.type === 'running') {
          status.textContent = 'Программа выполняется…';
          clearTimeout(timeout);
          timeout = setTimeout(() => complete({
            status: 'Программа остановлена по времени',
            diagnostics: data.diagnostics,
          }), 3000);
        } else if (data.type === 'result') complete(data);
      };
      session.onerror = event => complete({ status: 'Не удалось загрузить среду запуска', output: event.message });
      session.postMessage({ source, input: stdin });
    } catch (error) {
      complete({ status: 'Не удалось загрузить среду запуска', output: error.message });
    }
  }

  fallback.addEventListener('input', () => changed('source', fallback.value));
  input.addEventListener('input', () => changed('input', input.value));
  start.addEventListener('click', run);
  stop.addEventListener('click', () => {
    if (!worker || !canInteract()) return;
    endRun();
    showOutput();
    status.textContent = 'Запуск остановлен';
  });
  $('coding-finish').addEventListener('click', () => {
    if (open && canInteract()) finish.hidden = false;
  });
  $('coding-continue').addEventListener('click', () => { finish.hidden = true; });
  $('coding-submit').addEventListener('click', () => {
    if (open && canInteract()) onFinish(snapshot());
  });

  return {
    open({ assignments: tasks, editor: language }, saved) {
      open = true;
      web = language === 'web';
      config = settings[language];
      $('coding-filename').textContent = config.filename;
      fallback.setAttribute('aria-label', config.label);
      $('coding-console').hidden = web;
      $('coding-input-help').hidden = web;
      $('coding-python-help').hidden = language !== 'python';
      $('coding-preview').hidden = !web;
      start.textContent = web ? 'Обновить предпросмотр' : 'Запустить';
      stop.hidden = web;
      tabs.hidden = tasks.length < 2;
      const session = {};
      opening = session;
      assignments = tasks;
      files = tasks.map(task => ({
        id: task.id, source: config.starter, input: '', output: '', diagnostics: '', status: '',
        ...saved.files.find(file => file.id === task.id),
      }));
      tabs.replaceChildren(...tasks.map((task, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.task = task.id;
        button.textContent = 'Задание ' + (index + 1);
        button.addEventListener('click', () => {
          if (open && selected !== task.id && canInteract()) {
            setTask(task.id);
            saveSoon();
          }
        });
        return button;
      }));
      setTask(tasks.find(task => task.id === saved.selected)?.id ?? tasks[0].id);
      fallback.hidden = false;
      editorMount.hidden = true;
      $('coding-editor-help').textContent = 'Загрузка подсказок…';
      import('./code-editor.js').then(({ createCodeEditor }) => {
        if (opening !== session) return;
        editorMount.hidden = false;
        editor = createCodeEditor(editorMount, source => changed('source', source), CPP_SOURCE_LIMIT, language);
        editor.load(current().source);
        editor.diagnostics(current().diagnostics);
        fallback.hidden = true;
        $('coding-editor-help').textContent = 'Ctrl+Пробел — подсказки';
      }).catch(() => {
        if (opening !== session) return;
        editor?.destroy();
        editor = undefined;
        editorMount.hidden = true;
        $('coding-editor-help').textContent = 'Подсказки редактора недоступны';
      });
    },
    close() {
      open = false;
      opening = undefined;
      clearTimeout(autosave);
      endRun();
      editor?.destroy();
      editor = undefined;
      if (web) preview.removeAttribute('srcdoc');
      clipboard = '';
      files = [];
    },
    snapshot,
    clipboard(action, target) {
      if (!open) return;
      const inEditor = editor && target.closest('#coding-editor');
      const replace = text => {
        if (inEditor) {
          editor.replaceSelection(text);
        } else {
          const { selectionStart, selectionEnd, maxLength, value } = target;
          const room = maxLength - value.length + selectionEnd - selectionStart;
          target.setRangeText(text.slice(0, Math.max(0, room)), selectionStart, selectionEnd, 'end');
          target.dispatchEvent(new Event('input', { bubbles: true }));
        }
      };
      if (action === 'v') {
        if (clipboard) replace(clipboard);
        return;
      }
      const text = inEditor ? editor.selectionText() : target.value.slice(target.selectionStart, target.selectionEnd);
      if (text) {
        clipboard = text;
        if (action === 'x') replace('');
      }
    },
  };
}
