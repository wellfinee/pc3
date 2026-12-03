function cppQuestion(text, options, correct, code = '', codeOptions = false) {
  return [text, options, correct, 1, { code, codeOptions, language: 'cpp' }];
}

export const previousCppTests = [
  ['Циклы, switch, массивы и функции', [
    cppQuestion('Что выведет программа?', ['3 8', '4 3', '5 -2', '4 0'], 2, `int n = 23;
int k = 0;
while (n >= 5) {
    n -= 5;
    ++k;
}
std::cout << k << ' ' << n;`),
    cppQuestion('Чему будет равно x после цикла?', ['4', '10', '3', '7'], 4, `int x = 4;
do {
    x += 3;
} while (x < 4);`),
    cppQuestion('Какое значение получит sum?', ['9', '12', '21', '6'], 1, `int sum = 0;
for (int i = 1; i <= 6; ++i) {
    if (i % 2 == 0) {
        continue;
    }
    sum += i;
}`),
    cppQuestion('Есть массив int a[6]. Какой цикл переберёт все его элементы от последнего к первому, если в теле используется a[i]?',
      ['for (int i = 6; i >= 0; --i)', 'for (int i = 5; i > 0; --i)',
        'for (int i = 5; i >= 0; --i)', 'for (int i = 0; i < 6; ++i)'], 3, '', true),
    cppQuestion('Чему будет равно result после выполнения switch?', ['8', '16', '10', '0'], 2, `int result = 5;
switch (2) {
    case 1: result += 2; break;
    case 2: result += 3;
    case 3: result *= 2; break;
    default: result = 0;
}`),
    cppQuestion('Что выведет этот switch?', ['0', '10', '20', '30'], 4, `int choice = 4;
int result = 0;

switch (choice) {
    case 1: result = 10; break;
    case 2: result = 20; break;
    default: result = 30;
}

std::cout << result;`),
    cppQuestion('Что выведет программа?', ['3 0', '3 4', '0 3', '7 0'], 1, `int a[5] = {7, 4};
a[2] = a[0] - a[1];
std::cout << a[2] << ' ' << a[4];`),
    cppQuestion('Какими станут первые два элемента массива?', ['8 3', '3 3', '8 8', '3 8'], 3, `int a[] = {3, 8, 5};
a[0] = a[1];
a[1] = a[0];`),
    cppQuestion("Что выведет вызов std::cout << f(-3) << ' ' << f(3);?", ['-3 4', '3 3', '4 4', '3 4'], 4, `int f(int x) {
    if (x < 0) {
        return -x;
    }
    return x + 1;
}`),
    cppQuestion('Функция void addFive(int x) { x += 5; } вызвана следующим образом. Что выведет программа?',
      ['12', '7', '5', 'Код не скомпилируется'], 2, `int n = 7;
addFive(n);
std::cout << n;`),
  ]],
  ['Типы данных, указатели и контейнеры', [
    cppQuestion('Какое числовое значение получит result после этой строки?', ['2.25', '3.0', '2.0', '2.5'], 3,
      'double result = 9 / 4;'),
    cppQuestion('Какие логические значения получат переменные a и b?',
      ['false, true', 'false, false', 'true, false', 'true, true'], 1, `int x = 0;
bool a = x;
bool b = -2;`),
    cppQuestion('Что выведет программа?', ['6 9', '9 6', '9 9', '6 6'], 3, `int x = 6;
int* p = &x;
*p += 3;
std::cout << x << ' ' << *p;`),
    cppQuestion('Есть переменная double x = 2.5;. Какая строка создаст указатель p и сохранит в нём адрес x?',
      ['double p = x;', 'int* p = &x;', 'double* p = x;', 'double* p = &x;'], 4, '', true),
    cppQuestion('Что выведет программа?', ['4', '9', '13', 'Адрес переменной b'], 2, `int a = 4;
int b = 9;
int* p = &a;
p = &b;

std::cout << *p;`),
    cppQuestion('Есть функция void addTwo(int* p) { *p += 2; } и переменная int n = 3;. Какой корректный вызов изменит n на 5?',
      ['addTwo(&n);', 'addTwo(n);', 'addTwo(*n);', 'addTwo(n + 2);'], 1, '', true),
    cppQuestion('Что выведет программа с vector?', ['3 12', '2 8', '3 4', '2 12'], 4, `std::vector<int> v = {4, 8};
v.push_back(10);
v.pop_back();
v[0] += v[1];
std::cout << v.size() << ' ' << v.front();`),
    cppQuestion('Каким станет вектор после вставки?', ['{9, 3, 5, 7}', '{3, 5, 9, 7}', '{3, 9, 5, 7}', '{3, 9, 7}'], 3,
      `std::vector<int> v = {3, 5, 7};
v.insert(v.begin() + 1, 9);`),
    cppQuestion('Что выведет программа с deque?', ['1 6 3', '2 6 3', '2 4 2', '4 6 2'], 2, `std::deque<int> d = {2, 4};
d.push_front(1);
d.push_back(6);
d.pop_front();
std::cout << d.front() << ' ' << d.back() << ' ' << d.size();`),
    cppQuestion('Каким станет список после вставки?',
      ['{10, 15, 20, 30}', '{10, 20, 15, 30}', '{15, 10, 20, 30}', '{10, 15, 30}'], 1, `std::list<int> items = {10, 20, 30};
auto it = items.begin();
++it;
items.insert(it, 15);`),
  ]],
  ['Контейнеры и итераторы', [
    cppQuestion('Какая команда даст порядок {2, 5, 7, 9}?',
      ['items.push_front(5);', 'items.insert_after(++it, 5);',
        'items.insert_after(items.before_begin(), 5);', 'items.insert_after(it, 5);'],
      4, `std::forward_list<int> items = {2, 7, 9};
auto it = items.begin();`, true),
    cppQuestion('Что выведет программа с очередью?', ['5 11', '11 8', '8 11', '8 5'], 3, `std::queue<int> q;
q.push(5);
q.push(8);
q.pop();
q.push(11);
std::cout << q.front() << ' ' << q.back();`),
    cppQuestion('Что выведет программа со стеком?', ['3 5 9', '9 5 3', '9 3 5', '5 9 3'], 2, `std::stack<int> s;
s.push(3);
s.push(9);
int a = s.top();
s.pop();
s.push(5);
int b = s.top();
s.pop();
std::cout << a << ' ' << b << ' ' << s.top();`),
    cppQuestion('В каком порядке будут выведены элементы?',
      ['4 2 1 3', '1 2 3 4 4', '4 3 2 1', '1 2 3 4'], 4, `std::set<int> s = {4, 2, 4, 1};
s.insert(3);
for (int value : s) {
    std::cout << value << ' ';
}`),
    cppQuestion('Что выведет программа с multiset?', ['0 1', '2 3', '1 2', '3 4'], 1, `std::multiset<int> s = {2, 2, 2, 4};
s.erase(2);
std::cout << s.count(2) << ' ' << s.size();`),
    cppQuestion('Что гарантировано при обходе этого контейнера?',
      ['Будет три элемента в порядке возрастания.', 'Будет четыре элемента, порядок не гарантирован.',
        'Будет три элемента, порядок не гарантирован.', 'Будет три элемента в порядке первого добавления.'], 3,
      'std::unordered_set<int> s = {5, 2, 5, 1};'),
    cppQuestion('Что выведет программа с unordered_multiset?', ['1 1', '3 2', '3 1', '4 2'], 2, `std::unordered_multiset<int> s = {4, 4, 2, 4};
s.insert(2);
std::cout << s.count(4) << ' ' << s.count(2);`),
    cppQuestion('Вектор v содержит хотя бы один элемент. Какое условие в цикле позволит обработать все элементы через *it?',
      ['it != v.end() - 1', 'it <= v.end()', 'it == v.end()', 'it != v.end()'], 4,
      'for (auto it = v.begin(); …; ++it)', true),
    cppQuestion('Как передвинуть итератор на элемент 13?',
      ['++it; ++it;', 'it += 2;', 'it = items.end(); --it;', '++it;'], 1, `std::list<int> items = {5, 8, 13, 21};
auto it = items.begin();`, true),
    cppQuestion('Контейнер s имеет тип std::set<int>. Как проверить, что число найдено, прежде чем читать *it?',
      ['it != s.begin()', 'it == s.end()', 'it != s.end()', '*it == 7'], 3, 'auto it = s.find(7);', true),
  ]],
];

export const cppTests = [
  ['Циклы, switch, массивы и функции', [
    cppQuestion('Что выведет программа?', ['1 19', '2 9', '3 4', '2 19'], 2, `int n = 38;
int count = 0;
while (n >= 10) {
    n /= 2;
    ++count;
}
std::cout << count << ' ' << n;`),
    cppQuestion('Сколько раз выполнится тело цикла?', ['0', '2', '3', '1'], 4, `int x = 8;
do {
    x -= 2;
} while (x < 5);`),
    cppQuestion('Какое значение получит sum?', ['10', '6', '17', '21'], 2, `int sum = 0;
for (int i = 1; i <= 6; ++i) {
    if (i % 4 == 0) {
        break;
    }
    sum += i;
}`),
    cppQuestion('Что выведет программа?', ['3', '10', '6', '8'], 3, `int result = 0;
switch (2) {
    case 1: result += 10; break;
    case 2: result += 4;
    case 3: result += 2; break;
    default: result = 8;
}
std::cout << result;`),
    cppQuestion('Какое значение получит result?', ['8', '20', '10', '4'], 1, `int choice = 5;
int result = 4;
switch (choice) {
    case 1:
    case 2: result = 20; break;
    default: result *= 2;
}`),
    cppQuestion('Какое условие переберёт все элементы массива без выхода за его границы?',
      ['i < 3', 'i <= 4', 'i > 4', 'i < 4'], 4, `int a[4] = {6, 3, 9, 2};
for (int i = 0; /* условие */; ++i) {
    std::cout << a[i] << ' ';
}`, true),
    cppQuestion('Что выведет программа?', ['0 5', '5 0', '5 2', '7 0'], 2, `int a[4] = {2, 7};
a[2] = a[1] - a[0];
std::cout << a[2] << ' ' << a[3];`),
    cppQuestion('Какими станут элементы массива?', ['{3, 6, 4}', '{6, 3, 4}', '{3, 4, 6}', '{4, 6, 3}'], 1, `int a[] = {6, 3, 4};
int first = a[0];
a[0] = a[1];
a[1] = first;`),
    cppQuestion('Какое число вернёт вызов add(2, 5)?', ['4', '7', '9', '12'], 3, `int add(int a, int b) {
    return a * 2 + b;
}`),
    cppQuestion('Функция void doubleValue(int x) { x *= 2; } вызвана следующим образом. Что будет выведено?',
      ['12', '3', '0', '6'], 4, `int n = 6;
doubleValue(n);
std::cout << n;`),
  ]],
  ['Типы данных, указатели и контейнеры', [
    cppQuestion('Какое значение получит result?', ['2.5', '2.0', '3.0', '2.4'], 1, 'double result = 5.0 / 2;'),
    cppQuestion('Какое значение получит переменная n?', ['-3', '1', '0', 'Код не скомпилируется'], 2, `bool flag = -3;
int n = flag;`),
    cppQuestion('Какая строка объявит указатель p и сохранит в нём адрес x?',
      ['int* p = x;', 'int p = &x;', 'int p = x;', 'int* p = &x;'], 4, 'int x = 12;', true),
    cppQuestion('Что выведет программа?', ['8', '11', '5', '3'], 3, `int x = 8;
int* p = &x;
*p -= 3;
std::cout << x;`),
    cppQuestion('Что выведет программа?', ['4 10', '4 12', '6 12', '6 10'], 2, `int a = 4;
int b = 10;
int* p = &a;
p = &b;
*p += 2;
std::cout << a << ' ' << b;`),
    cppQuestion('Функция void reset(int* p) { *p = 0; } должна изменить переменную int n = 7;. Как её вызвать?',
      ['reset(&n);', 'reset(n);', 'reset(*n);', 'reset(0);'], 1, '', true),
    cppQuestion('Что выведет программа с vector?', ['3 8', '2 5', '2 1', '2 8'], 4, `std::vector<int> v = {5, 1};
v.pop_back();
v.push_back(8);
std::cout << v.size() << ' ' << v.back();`),
    cppQuestion('Каким станет вектор?', ['{2, 4}', '{2, 4, 6}', '{2, 6}', '{4, 6}'], 3, `std::vector<int> v = {2, 4, 6};
v.erase(v.begin() + 1);`),
    cppQuestion('Что выведет программа с deque?', ['2 8 3', '2 5 3', '3 5 3', '2 5 4'], 2, `std::deque<int> d = {3, 5};
d.push_front(2);
d.push_back(8);
d.pop_back();
std::cout << d.front() << ' ' << d.back() << ' ' << d.size();`),
    cppQuestion('Каким станет список?', ['{5, 10, 20}', '{5, 20}', '{10, 20, 5}', '{5, 10}'], 1, `std::list<int> items = {10, 20, 30};
items.pop_back();
items.push_front(5);`),
  ]],
  ['Контейнеры и итераторы', [
    cppQuestion('Какой командой вставить число 7 между 4 и 9?',
      ['items.push_front(7);', 'items.insert_after(++it, 7);', 'items.insert_after(it, 7);',
        'items.insert_after(items.before_begin(), 7);'], 3, `std::forward_list<int> items = {4, 9, 12};
auto it = items.begin();`, true),
    cppQuestion('Что выведет программа с очередью?', ['6 3', '9 3', '6 9', '3 9'], 4, `std::queue<int> q;
q.push(6);
q.push(3);
q.push(9);
q.pop();
std::cout << q.front() << ' ' << q.back();`),
    cppQuestion('Что выведет программа со стеком?', ['8 4', '4 8', '8 2', '4 2'], 1, `std::stack<int> s;
s.push(2);
s.push(4);
s.push(8);
int first = s.top();
s.pop();
std::cout << first << ' ' << s.top();`),
    cppQuestion('В каком порядке будут выведены элементы?', ['7 3 1', '1 3 7', '1 3 7 7', '7 1 3'], 2, `std::set<int> s = {7, 1, 7};
s.insert(3);
for (int value : s) {
    std::cout << value << ' ';
}`),
    cppQuestion('Что выведет программа с multiset?', ['3 4', '0 2', '2 3', '2 4'], 4, `std::multiset<int> s = {5, 1, 5};
s.insert(1);
std::cout << s.count(5) << ' ' << s.size();`),
    cppQuestion('Что известно о результате обхода контейнера?',
      ['Элементы будут выведены по возрастанию.', 'Будет выведено четыре элемента.',
        'Будет выведено три элемента, порядок не гарантируется.', 'Элементы будут выведены в порядке вставки.'], 3, `std::unordered_set<int> s = {8, 1, 8, 5};
for (int value : s) {
    std::cout << value << ' ';
}`),
    cppQuestion('Что выведет программа с unordered_multiset?', ['3 1', '0 1', '2 2', '1 2'], 2, `std::unordered_multiset<int> s = {4, 4, 9, 4};
s.erase(4);
std::cout << s.count(4) << ' ' << s.size();`),
    cppQuestion('Что выведет программа?', ['14', '8', '6', '16'], 1, `std::vector<int> v = {6, 8, 2};
int sum = 0;
for (auto it = v.begin(); it != v.end(); ++it) {
    if (*it > 2) {
        sum += *it;
    }
}
std::cout << sum;`),
    cppQuestion('Что выведет программа?', ['12', '6', '4', '3'], 4, `std::list<int> items = {12, 6, 3};
auto it = items.end();
--it;
std::cout << *it;`),
    cppQuestion('Как корректно проверить, что поиск не нашёл число 6?',
      ['it == s.begin()', 'it != s.end()', 'it == s.end()', '*it == 6'], 3, `std::set<int> s = {2, 4, 8};
auto it = s.find(6);`, true),
  ]],
];
