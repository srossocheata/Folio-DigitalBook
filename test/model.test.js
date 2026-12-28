import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, normalizeState, newPage, changeTemplate } from '../src/model.js';

test('initial notebook has a page in every section', () => {
  const state = initialState();
  assert.equal(Object.keys(state.pages).length, 4);
  for (const pages of Object.values(state.pages)) assert.equal(pages.length, 1);
  assert.deepEqual(normalizeState(state), stateWithOptionalFields(state));
});
function stateWithOptionalFields(state) {
  const copy = structuredClone(state);
  for (const pages of Object.values(copy.pages)) for (const p of pages) p.mergedCornell = undefined;
  return copy;
}
test('legacy pages retain their content and clamp page positions', () => {
  const state = initialState();
  state.pages.work[0].content = '<p>Meeting notes</p>';
  state.activePageIndex.work = 99;
  const restored = normalizeState(state);
  assert.equal(restored.pages.work[0].content, '<p>Meeting notes</p>');
  assert.equal(restored.activePageIndex.work, 0);
});
test('Cornell conversion preserves each field on a round trip', () => {
  const p = newPage('cornell');
  p.cornell = { cue: 'Question', notes: 'Details', summary: 'Takeaway' };
  changeTemplate(p, 'lined');
  assert.match(p.content, /Question/);
  assert.match(p.content, /Takeaway/);
  changeTemplate(p, 'cornell');
  assert.deepEqual(p.cornell, { cue: 'Question', notes: 'Details', summary: 'Takeaway' });
});
test('edited standard content becomes Cornell notes', () => {
  const p = newPage();
  p.content = 'Original';
  changeTemplate(p, 'cornell');
  assert.equal(p.cornell.notes, 'Original');
  p.cornell.summary = 'Summary';
  changeTemplate(p, 'dot');
  p.content += ' Updated';
  changeTemplate(p, 'cornell');
  assert.equal(p.cornell.notes, 'Original<p><b>Summary</b></p>Summary Updated');
  assert.equal(p.cornell.summary, '');
});
test('invalid backups are rejected', () => {
  assert.throws(() => normalizeState({}));
  assert.throws(() => normalizeState({ pages: { classes: [] } }));
});
