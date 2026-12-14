"use client";

import { useEffect, useRef, useState } from "react";
import { FieldError } from "@/components/admin/fields";
import { adminToolbarButtonClass, fieldClass, labelClass } from "@/lib/styles";

const commands = [
  { label: "P", command: "formatBlock", value: "p", title: "Paragraph" },
  { label: "H2", command: "formatBlock", value: "h2", title: "Heading 2 — main section" },
  { label: "H3", command: "formatBlock", value: "h3", title: "Heading 3 — sub-section" },
  { label: "Bold", command: "bold" },
  { label: "Italic", command: "italic" },
  { label: "List", command: "insertUnorderedList" },
  { label: "Numbered", command: "insertOrderedList" },
  { label: "Quote", command: "formatBlock", value: "blockquote" },
];

export function RichTextEditor({
  defaultValue = "",
  error,
  hint,
}: {
  defaultValue?: string;
  error?: string;
  hint?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState(defaultValue);
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current || !ref.current) return;
    ref.current.innerHTML = defaultValue || "<p></p>";
    loaded.current = true;
  }, [defaultValue]);

  function sync() {
    setHtml(ref.current?.innerHTML ?? "");
  }

  function apply(command: string, value?: string) {
    ref.current?.focus();
    document.execCommand(command, false, value);
    sync();
  }

  function addLink() {
    const url = window.prompt("Link URL");
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      window.alert("Use an http or https link.");
      return;
    }
    apply("createLink", url);
  }

  return (
    <div>
      <span className={labelClass}>Article body</span>
      <div className="mb-2 flex flex-wrap gap-2">
        {commands.map((item) => (
          <button
            key={item.label}
            type="button"
            title={item.title ?? item.label}
            className={adminToolbarButtonClass}
            onClick={() => apply(item.command, item.value)}
          >
            {item.label}
          </button>
        ))}
        <button type="button" className={adminToolbarButtonClass} onClick={addLink}>
          Link
        </button>
        <button type="button" className={adminToolbarButtonClass} onClick={() => apply("removeFormat")}>
          Clear
        </button>
      </div>
      <div
        ref={ref}
        className={`richtext editor ${fieldClass} min-h-[14rem] px-3.5 py-3`}
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label="Article body"
        onInput={sync}
        onPaste={(event) => {
          event.preventDefault();
          const text = event.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
          sync();
        }}
      />
      <input type="hidden" name="content" value={html} />
      {hint && !error ? <p className="mt-1 text-xs text-neutral-500">{hint}</p> : null}
      <FieldError message={error} />
    </div>
  );
}
