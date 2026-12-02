export function renderPracticeExamples(examples = []) {
  return examples.map(({ input, output, note }, index) => {
    const figure = document.createElement('figure');
    figure.className = 'practice-example';
    const title = document.createElement('figcaption');
    title.textContent = 'Пример ' + (index + 1);
    const values = document.createElement('dl');
    for (const [label, value] of [['Что ввести', input], ['Что должно получиться', output]]) {
      const column = document.createElement('div');
      const term = document.createElement('dt');
      term.textContent = label;
      const definition = document.createElement('dd');
      const block = document.createElement('pre');
      block.textContent = value;
      definition.append(block);
      column.append(term, definition);
      values.append(column);
    }
    figure.append(title, values);
    if (note) {
      const explanation = document.createElement('p');
      explanation.textContent = note;
      figure.append(explanation);
    }
    return figure;
  });
}
