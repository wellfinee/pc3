const elementNames = new Set('h1 h2 h3 h4 h5 h6 p span div header nav main section article aside footer style a br hr ul ol li strong em b i'.split(' '));
const attributeNames = new Set(['class', 'id', 'style', 'title', 'lang', 'dir']);
const htmlNamespace = 'http://www.w3.org/1999/xhtml';
const policy = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";

export function renderWebPreview(frame, source) {
  // Parsing in a template keeps the submission inert before it reaches the sandbox.
  const template = document.createElement('template');
  template.innerHTML = source;
  for (const element of template.content.querySelectorAll('*')) {
    if (element.namespaceURI !== htmlNamespace || !elementNames.has(element.localName)) {
      element.remove();
      continue;
    }
    for (const attribute of [...element.attributes]) {
      if (!attributeNames.has(attribute.name)) element.removeAttributeNode(attribute);
    }
  }
  frame.srcdoc = '<!doctype html><html lang="ru"><head><meta charset="utf-8">'
    + '<meta http-equiv="Content-Security-Policy" content="' + policy + '">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1"></head><body>'
    + template.innerHTML + '</body></html>';
}

export function createWebPreview(title) {
  const frame = document.createElement('iframe');
  frame.className = 'web-preview';
  frame.title = title;
  frame.setAttribute('sandbox', '');
  frame.setAttribute('referrerpolicy', 'no-referrer');
  frame.tabIndex = -1;
  return frame;
}
