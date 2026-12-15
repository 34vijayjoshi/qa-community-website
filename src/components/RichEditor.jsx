import { useEffect, useRef, useState } from 'react';
import {
  Bold, Italic, Underline, Strikethrough, Heading3, List, ListOrdered,
  Quote, Code, Link2, RemoveFormatting,
} from 'lucide-react';
import { plainTextToHtml, sanitizeHtml, htmlToText } from '../lib/sanitize.js';
import { validateLinkUrl } from '../lib/validation.js';

/**
 * Rich-text editor (contentEditable + toolbar). Emits sanitized HTML via
 * onChange. Initial value may be legacy plain text (converted for editing)
 * or rich HTML (sanitized before display). Paste is forced to plain text
 * so pasted markup can never inject anything.
 */
export default function RichEditor({
  id, label, value, format, onChange, placeholder, maxChars, error,
}) {
  const ref = useRef(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');
  const [charCount, setCharCount] = useState(0);
  const lastEmitted = useRef(null);

  // Initialise / re-initialise when the parent swaps the document
  // (e.g. draft restored, switching to edit another answer).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const incoming = value || '';
    if (lastEmitted.current === incoming) return;
    const html = format === 'html' ? sanitizeHtml(incoming) : plainTextToHtml(incoming);
    if (el.innerHTML !== html) el.innerHTML = html;
    lastEmitted.current = incoming;
    setCharCount(htmlToText(html).length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const emit = () => {
    const el = ref.current;
    if (!el) return;
    const clean = sanitizeHtml(el.innerHTML);
    lastEmitted.current = clean;
    setCharCount(htmlToText(clean).length);
    onChange(clean, 'html');
  };

  const exec = (command, arg = null) => {
    ref.current?.focus();
    document.execCommand(command, false, arg);
    emit();
  };

  const wrapInCode = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      exec('insertHTML', '<code>code</code>&nbsp;');
      return;
    }
    const text = sel.toString();
    const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    exec('insertHTML', `<code>${escaped}</code>`);
  };

  const applyLink = () => {
    const err = validateLinkUrl(linkUrl);
    if (err) { setLinkError(err); return; }
    setLinkError('');
    setLinkOpen(false);
    exec('createLink', linkUrl.trim());
    setLinkUrl('');
  };

  const onPaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
    emit();
  };

  const tools = [
    { label: 'Bold', icon: Bold, run: () => exec('bold') },
    { label: 'Italic', icon: Italic, run: () => exec('italic') },
    { label: 'Underline', icon: Underline, run: () => exec('underline') },
    { label: 'Strikethrough', icon: Strikethrough, run: () => exec('strikeThrough') },
    { label: 'Heading', icon: Heading3, run: () => exec('formatBlock', 'h3') },
    { label: 'Bullet list', icon: List, run: () => exec('insertUnorderedList') },
    { label: 'Numbered list', icon: ListOrdered, run: () => exec('insertOrderedList') },
    { label: 'Quote', icon: Quote, run: () => exec('formatBlock', 'blockquote') },
    { label: 'Inline code', icon: Code, run: wrapInCode },
    { label: 'Add link', icon: Link2, run: () => setLinkOpen((v) => !v) },
    { label: 'Clear formatting', icon: RemoveFormatting, run: () => exec('removeFormat') },
  ];

  return (
    <div>
      <span className="label" id={`${id}-label`}>{label}</span>
      <div className="editor-shell">
        <div
          className="flex flex-wrap items-center gap-0.5 rounded-t-xl border border-b-0 border-stone-300 bg-stone-50 px-1.5 py-1 dark:border-stone-700 dark:bg-stone-800/70"
          role="toolbar"
          aria-label="Text formatting"
        >
          {tools.map(({ label: toolLabel, icon: Icon, run }) => (
            <button
              key={toolLabel}
              type="button"
              title={toolLabel}
              aria-label={toolLabel}
              className="btn-ghost !px-2 !py-1.5"
              onMouseDown={(e) => e.preventDefault()}
              onClick={run}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </button>
          ))}
        </div>
        {linkOpen && (
          <div className="flex flex-wrap items-center gap-2 border border-b-0 border-stone-300 bg-white px-3 py-2 dark:border-stone-700 dark:bg-stone-800">
            <label className="sr-only" htmlFor={`${id}-link`}>Link URL</label>
            <input
              id={`${id}-link`}
              className="input !w-auto flex-1"
              placeholder="https://example.com"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyLink(); } }}
            />
            <button type="button" className="btn-primary !px-3 !py-1.5" onClick={applyLink}>
              Insert link
            </button>
            {linkError && <p className="field-error w-full">{linkError}</p>}
          </div>
        )}
        <div
          ref={ref}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={`${id}-label`}
          aria-invalid={Boolean(error)}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          className="rich-text rich-editor-surface"
          onInput={emit}
          onBlur={emit}
          onPaste={onPaste}
        />
      </div>
      <div className="mt-1 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
        <span>Formatting is saved safely — scripts and unsafe links are removed.</span>
        {maxChars ? <span>{charCount}/{maxChars}</span> : null}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
