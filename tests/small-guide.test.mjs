import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root = process.argv[2] ?? process.cwd();
const code = fs.readFileSync(path.join(root, 'public/guide-prompts.js'), 'utf8');
for (const slug of ['small-first-tattoo-ideas', 'first-tattoo-ideas', 'first-tattoo-placement', 'first-tattoo-size']) {
  const handlers = {}, events = [], navigations = [];
  const card = {dataset: {guideCase: 'single-leaf'}, querySelector: () => ({value: 'one leaf'})};
  const link = {dataset: {style: 'Minimalist', placement: 'Wrist', size: 'Small', complexity: 'Beginner friendly'}, closest: () => card};
  vm.runInNewContext(code, {
    document: {addEventListener: (name, fn) => handlers[name] = fn},
    window: {location: {pathname: '/guides/' + slug, assign: url => navigations.push(url)}, dispatchEvent: event => events.push(event)},
    CustomEvent: class {constructor(type, init) {this.type = type; this.detail = init.detail;}}, URLSearchParams
  });
  await handlers.click({target: {closest: selector => selector === '[data-use-guide-prompt]' ? link : null}, preventDefault() {}});
  assert.equal(events[0].detail.guide, slug, 'correct guide attribution');
  const params = new URL(navigations[0], 'https://example.com').searchParams;
  assert.equal(params.get('guide'), slug);
  assert.equal(params.get('idea'), 'one leaf');
  assert.equal(params.get('size'), 'Small');
}
const html = fs.readFileSync(path.join(root, 'guides/small-first-tattoo-ideas.html'), 'utf8');
assert.equal((html.match(/data-use-guide-prompt/g) || []).length, 6);
assert.equal((html.match(/<h1>/g) || []).length, 1);
for (const [, src] of html.matchAll(/<img[^>]+src="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(root, 'public', src)), src);
console.log('Small guide content and four-guide attribution passed');
