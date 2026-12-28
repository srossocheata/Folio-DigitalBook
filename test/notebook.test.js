import test from 'node:test';
import assert from 'node:assert/strict';
import { createPage, touchPage, normalizeTags, sortPages } from '../src/state/notebook.js';
import { validatePage, validatePages } from '../src/utils/validators.js';
import { makeBackup, parseBackup, migrateLegacy } from '../src/services/backup.js';
import { searchPages, allTags } from '../src/services/search.js';
import { pageMarkdown } from '../src/services/export.js';

test('new pages have independent sections, IDs and timestamps', () => {
  const first = createPage('First');
  const second = createPage('Second');
  assert.notEqual(first.id, second.id);
  assert.ok(Number.isFinite(Date.parse(first.createdAt)));
  assert.deepEqual(first.studySections, { cues: '', notes: '', summary: '' });
  first.studySections.cues = 'Why?';
  assert.equal(second.studySections.cues, '');
  const updated = touchPage(first, { title: 'Renamed' });
  assert.equal(updated.id, first.id);
  assert.equal(updated.createdAt, first.createdAt);
  assert.equal(updated.title, 'Renamed');
});

test('tags normalize, deduplicate and filter across content and study sections', () => {
  assert.deepEqual(normalizeTags(' Work, work, Ideas, '), ['work', 'ideas']);
  const first = createPage('Planning');
  first.tags = ['work'];
  first.content = '<p>Roadmap</p>';
  first.studySections.cues = '<p>Milestones?</p>';
  const second = createPage('Reading');
  second.tags = ['books'];
  assert.deepEqual(searchPages([first, second], 'roadmap'), [first]);
  assert.deepEqual(searchPages([first, second], 'milestones', 'work'), [first]);
  assert.deepEqual(searchPages([first, second], 'missing'), []);
  assert.deepEqual(allTags([first, second]), ['books', 'work']);
});

test('backup round trip preserves pages and independent study content', () => {
  const page = createPage('Lecture');
  page.content = '<h2>Topic</h2><p>Details</p>';
  page.studySections = { cues: 'Question', notes: 'Notes', summary: 'Summary' };
  page.tags = ['study'];
  assert.deepEqual(parseBackup(makeBackup([page])), [page]);
  assert.deepEqual(parseBackup(makeBackup([])), []);
});

test('invalid or duplicate backup pages are rejected', () => {
  const page = createPage();
  assert.throws(() => parseBackup('{'));
  assert.throws(() => parseBackup(JSON.stringify({ format: 'other', version: 1, pages: [] })));
  assert.throws(() => validatePages([page, page]), /Duplicate/);
  assert.throws(() => validatePage({ ...page, studySections: null }));
  assert.throws(() => validatePage({ ...page, updatedAt: 'invalid' }));
});

test('legacy sections migrate to tags and preserve content', () => {
  const pages = migrateLegacy({ pages: { classes: [{ id: 'old-id', title: 'Lecture', tags: 'Study, Ideas',
    template: 'cornell', content: '', cornell: { cue: 'Question', notes: 'Details', summary: 'Takeaway' } }] } });
  assert.equal(pages[0].id, 'old-id');
  assert.deepEqual(pages[0].tags, ['study', 'ideas', 'classes']);
  assert.deepEqual(pages[0].studySections, { cues: 'Question', notes: 'Details', summary: 'Takeaway' });
});

test('sort does not mutate the original page list', () => {
  const first = { ...createPage('Old'), updatedAt: '2020-01-01T00:00:00.000Z' };
  const second = { ...createPage('New'), updatedAt: '2025-01-01T00:00:00.000Z' };
  const pages = [first, second];
  assert.deepEqual(sortPages(pages), [second, first]);
  assert.deepEqual(pages, [first, second]);
});

test('empty page Markdown contains its title', () => {
  assert.equal(pageMarkdown(createPage('Outline')), '# Outline\n');
});

