"use client";

import { useEffect, useRef, useState } from "react";
import { transliterate } from "../domain/transliterate";
import { copyText } from "../platform/copy-text";

type Copy = { input: string; ok: boolean };

export function Transliterator() {
  const [text, setText] = useState("");
  const [copy, setCopy] = useState<Copy | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const output = transliterate(text);

  // Text typed before hydration is in the box but not in state.
  useEffect(() => setText(input.current!.value), []);

  // A copy that settles after the input changed belongs to old text, so it shows nothing.
  const status = copy?.input === text ? (copy.ok ? "Копирано" : "Копирането не успя") : "";

  return (
    <>
      <p>
        <label htmlFor="cyrillic">Текст на кирилица</label>
        <br />
        <textarea
          id="cyrillic"
          ref={input}
          rows={6}
          cols={50}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setCopy(null);
          }}
        />
      </p>
      <p>
        <label htmlFor="latin">Текст на латиница</label>
        <br />
        <textarea id="latin" rows={6} cols={50} value={output} readOnly />
      </p>
      <p>
        <button type="button" disabled={output === ""} onClick={() => void copyText(output).then((ok) => setCopy({ input: text, ok }))}>
          Копирай
        </button>{" "}
        <span role="status" aria-live="polite">
          {status}
        </span>
      </p>
    </>
  );
}
