import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeHtml, htmlToText, plainTextToHtml, isSafeUrl, postText,
} from '../src/lib/sanitize.js';

test('sanitizer strips scripts and event handlers', () => {
  assert.equal(sanitizeHtml('<p onclick="alert(1)">hi<script>alert(2)</script></p>'), '<p>hi</p>');
  assert.equal(sanitizeHtml('<img src=x onerror=alert(1)>text'), 'text');
  assert.equal(sanitizeHtml('<iframe src="https://evil.example"></iframe>safe'), 'safe');
  assert.equal(sanitizeHtml('<svg><animate onbegin=alert(1)></svg>ok'), 'ok');
  assert.equal(sanitizeHtml('<style>body{display:none}</style>visible'), 'visible');
  assert.equal(sanitizeHtml('<!-- comment --><p>shown</p>'), '<p>shown</p>');
});

test('sanitizer blocks javascript: and data: URLs, allows https/mailto/hash', () => {
  assert.equal(sanitizeHtml('<a href="javascript:alert(1)">x</a>'), '<a>x</a>');
  assert.equal(sanitizeHtml('<a href="java\tscript:alert(1)">x</a>'), '<a>x</a>');
  assert.equal(sanitizeHtml('<a href="JaVaScRiPt:alert(1)">x</a>'), '<a>x</a>');
  const dataUrl = sanitizeHtml('<a href="data:text/html,<script>alert(1)</script>">x</a>');
  assert.ok(!dataUrl.includes('<a href="data:') && !dataUrl.includes('<script'));
  assert.match(sanitizeHtml('<a href="https://example.com">ok</a>'), /href="https:\/\/example\.com" target="_blank" rel="noopener noreferrer nofollow"/);
  assert.match(sanitizeHtml('<a href="mailto:a@b.com">mail</a>'), /href="mailto:a@b\.com"/);
  assert.match(sanitizeHtml('<a href="#/question/q1">local</a>'), /href="#\/question\/q1"/);
  assert.equal(isSafeUrl('https://example.com'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('//evil.example'), false);
});

test('sanitizer strips attributes and unknown tags, keeps allowed formatting', () => {
  assert.equal(
    sanitizeHtml('<p style="color:red" class="x"><strong>bold</strong> <em>it</em></p>'),
    '<p><strong>bold</strong> <em>it</em></p>',
  );
  assert.equal(sanitizeHtml('<div>div text</div><span>span</span>'), '<p>div text</p>span');
  assert.equal(sanitizeHtml('<unknown a="1">kept text</unknown>'), 'kept text');
  assert.equal(
    sanitizeHtml('<ul><li>one</li><li>two</li></ul><blockquote>q</blockquote>'),
    '<ul><li>one</li><li>two</li></ul><blockquote>q</blockquote>',
  );
});

test('sanitizer repairs broken nesting and escapes text', () => {
  assert.equal(sanitizeHtml('<p><strong>bold</p>after'), '<p><strong>bold</strong></p>after');
  assert.equal(sanitizeHtml('a < b & "quotes"'), 'a &lt; b &amp; &quot;quotes&quot;');
  assert.equal(sanitizeHtml('<p>unclosed'), '<p>unclosed</p>');
  assert.equal(sanitizeHtml(''), '');
  assert.equal(sanitizeHtml(null), '');
});

test('plainTextToHtml converts bullets, code fences and tables', () => {
  const html = plainTextToHtml(
    'Intro line.\n\n• first\n• second\n\n```\nconst x = 1 < 2;\n```\n\nPoint | A | B\nSpeed | fast | slow\n\nInterview tip: say this.',
  );
  assert.match(html, /<p>Intro line\.<\/p>/);
  assert.match(html, /<ul><li>first<\/li><li>second<\/li><\/ul>/);
  assert.match(html, /<pre><code>const x = 1 &lt; 2;<\/code><\/pre>/);
  assert.match(html, /<table><thead><tr><th>Point<\/th><th>A<\/th><th>B<\/th><\/tr><\/thead>/);
  assert.match(html, /<td>fast<\/td>/);
  assert.match(html, /<strong>Interview tip:<\/strong>/);
  // Output must be stable under the sanitizer (safe to render).
  assert.equal(sanitizeHtml(html), html);
});

test('plainTextToHtml escapes HTML in legacy text', () => {
  const html = plainTextToHtml('Use the <div> tag & "quotes"');
  assert.equal(html, '<p>Use the &lt;div&gt; tag &amp; &quot;quotes&quot;</p>');
});

test('htmlToText and postText extract readable text', () => {
  assert.equal(
    htmlToText('<p>Hello <strong>world</strong></p><ul><li>one</li><li>two</li></ul>'),
    'Hello world\none\ntwo',
  );
  assert.equal(postText({ body: '<p>Rich <em>text</em></p>', format: 'html' }), 'Rich text');
  assert.equal(postText({ description: 'Plain text', format: 'text' }), 'Plain text');
});
