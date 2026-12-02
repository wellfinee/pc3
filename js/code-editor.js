import {
  basicSetup, cpp, cppLanguage, EditorState, EditorView, html, indentWithTab, keymap, python, setDiagnostics,
} from '../vendor/editor.js';

const keywords = ('auto bool break case char char8_t concept const consteval constexpr constinit continue default do ' +
  'double else false float for if int long requires return short signed sizeof switch true unsigned void while').split(' ');
const library = ['cin', 'cout', 'cerr', 'endl', 'string', 'vector', 'deque', 'list', 'forward_list', 'queue',
  'stack', 'set', 'multiset', 'unordered_set', 'unordered_multiset', 'span', 'ranges', 'views'];
const headers = ['iostream', 'string', 'vector', 'deque', 'list', 'forward_list', 'queue', 'stack', 'set',
  'unordered_set', 'algorithm', 'iterator', 'cmath', 'iomanip', 'concepts', 'ranges', 'span'];
const sequence = ['begin()', 'end()', 'empty()', 'size()', 'front()', 'back()', 'erase()', 'insert()', 'clear()'];
const associative = ['begin()', 'end()', 'empty()', 'size()', 'count()', 'find()', 'erase()', 'insert()', 'clear()'];
const members = {
  vector: [...sequence, 'push_back()', 'pop_back()', 'at()', 'resize()'],
  deque: [...sequence, 'push_front()', 'push_back()', 'pop_front()', 'pop_back()', 'at()'],
  list: [...sequence, 'push_front()', 'push_back()', 'pop_front()', 'pop_back()', 'remove()', 'sort()', 'unique()'],
  forward_list: ['begin()', 'end()', 'before_begin()', 'empty()', 'front()', 'clear()', 'push_front()', 'pop_front()', 'insert_after()', 'erase_after()', 'remove()', 'sort()', 'unique()'],
  queue: ['empty()', 'size()', 'front()', 'back()', 'push()', 'pop()'],
  stack: ['empty()', 'size()', 'top()', 'push()', 'pop()'],
  set: associative,
  multiset: associative,
  unordered_set: associative,
  unordered_multiset: associative,
};

function options(names, type) {
  return names.map(label => ({ label, type }));
}

function completeCpp(context) {
  const { state, pos, explicit } = context;
  const line = state.doc.lineAt(pos);
  const left = state.sliceDoc(line.from, pos);
  const include = left.match(/^\s*#\s*include\s*<([a-z_]*)$/);
  if (include) {
    const hasCloser = state.sliceDoc(pos, pos + 1) === '>';
    return {
      from: pos - include[1].length,
      options: headers.map(label => ({ label, type: 'namespace', apply: label + (hasCloser ? '' : '>') })),
    };
  }
  const member = left.match(/\b(\w+)\.(\w*)$/);
  const earlier = state.sliceDoc(0, pos);
  if (member) {
    const declarations = earlier.matchAll(/\b(\w+)\s*<[^;\n]+?>\s*(\w+)\b/g);
    const matches = [...declarations].filter(match => match[2] === member[1]);
    const methods = members[matches.at(-1)?.[1]];
    if (methods) {
      return {
        from: pos - member[2].length,
        options: methods.map(label => ({
          label,
          type: 'method',
          apply(view, _, from, to) {
            const hasParenthesis = view.state.sliceDoc(to, to + 1) === '(';
            const text = hasParenthesis ? label.slice(0, -2) : label;
            const anchor = from + text.length + (hasParenthesis ? 1 : -1);
            view.dispatch({ changes: { from, to, insert: text }, selection: { anchor } });
          },
        })),
      };
    }
  }
  const word = context.matchBefore(/[a-zA-Z_]\w*/);
  const from = word?.from ?? pos;
  if (/\bstd::$/.test(state.sliceDoc(Math.max(0, from - 5), from))) {
    return { from, options: options(library, 'variable') };
  }
  if (!word && !explicit) return null;
  const names = [...new Set([...earlier.matchAll(/\b(?:int|double|float|bool|char|auto|void)\s*[*&]?\s+(\w+)\b/g)]
    .map(match => match[1]))];
  return { from, options: [...options(keywords, 'keyword'), ...options(library, 'variable'), ...options(names, 'variable')] };
}

export function createCodeEditor(parent, onChange, limit, language) {
  let loading = false;
  const settings = {
    web: { label: 'Код HTML и CSS', mode: () => html() },
    python: { label: 'Код Python', mode: () => python() },
    cpp: { label: 'Код C++', mode: () => [cpp(), cppLanguage.data.of({ autocomplete: completeCpp })] },
  };
  const { label, mode } = settings[language];
  const extensions = [
    basicSetup, mode(),
    keymap.of([indentWithTab]),
    EditorState.changeFilter.of(transaction => !transaction.docChanged || transaction.newDoc.length <= limit),
    EditorView.contentAttributes.of({ 'aria-label': label, spellcheck: 'false', autocapitalize: 'none' }),
    EditorView.updateListener.of(update => {
      if (!loading && update.docChanged) onChange(update.state.doc.toString());
    }),
  ];
  const view = new EditorView({ parent, extensions });
  return {
    load(code) {
      loading = true;
      // Каждый файл получает свою историю правок. Undo не затрагивает другую задачу.
      view.setState(EditorState.create({ doc: code, extensions }));
      loading = false;
    },
    selectionText() {
      const { from, to } = view.state.selection.main;
      return view.state.sliceDoc(from, to);
    },
    replaceSelection(text) {
      view.dispatch(view.state.replaceSelection(text));
    },
    diagnostics(text) {
      const diagnostics = [];
      if (language === 'python') {
        const message = text.trim().split('\n').at(-1);
        const rows = new Set([...text.matchAll(/^\s*File "\/?main\.py", line (\d+)/gm)].map(match => Number(match[1])));
        for (const row of rows) {
          const line = view.state.doc.line(Math.max(1, Math.min(row, view.state.doc.lines)));
          diagnostics.push({ from: line.from, to: line.to, severity: 'error', message });
        }
      }
      for (const [, row, col, kind, message] of text.matchAll(/^(?:.*[/\\])?main\.cpp:(\d+):(\d+): (fatal error|error|warning): (.*)$/gm)) {
        const line = view.state.doc.line(Math.min(Number(row), view.state.doc.lines));
        const from = Math.min(line.from + Math.max(0, Number(col) - 1), line.to);
        diagnostics.push({ from, to: Math.min(from + 1, line.to), severity: kind === 'warning' ? 'warning' : 'error', message });
      }
      view.dispatch(setDiagnostics(view.state, diagnostics));
    },
    destroy() { view.destroy(); },
  };
}
