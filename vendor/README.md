# Browser C++ dependencies

- browsercc 0.1.1 supplies Clang, LLD, the WASI sysroot and its JavaScript loader. The optional C++20 precompiled header is omitted. [Upstream package](https://www.npmjs.com/package/browsercc/v/0.1.1)
- `editor.js` bundles CodeMirror 6.0.2, the C++ language extension 6.0.3, the HTML language extension 6.4.12, the Python language extension 6.2.1, and their runtime dependencies. [CodeMirror](https://codemirror.net/)
- `wasi.js` bundles browser_wasi_shim 0.4.2. [Upstream repository](https://github.com/bjorn3/browser_wasi_shim)
- `python/python.wasm` is the CPython 3.11.0 WASI command from the cpython-wasm-test release. `python/python311.zip` repackages its Python standard-library sources for the browser filesystem. [Upstream release](https://github.com/tiran/cpython-wasm-test/releases/tag/v3.11.0)
- `docx.js` is the browser-compatible ES module distributed by docx 9.6.1. It generates result reports on the device. [Upstream project](https://github.com/dolanmiu/docx)

Licenses for the distributed components are in `licenses/`.
