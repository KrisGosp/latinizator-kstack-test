"use client";

import { useEffect, useRef, useState } from "react";
import { transliterate } from "../domain/transliterate";

export function Transliterator() {
  const [text, setText] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);

  // Text typed before hydration is in the box but not in state.
  useEffect(() => setText(input.current!.value), []);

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
          onChange={(event) => setText(event.target.value)}
        />
      </p>
      <p>
        <label htmlFor="latin">Текст на латиница</label>
        <br />
        <textarea id="latin" rows={6} cols={50} value={transliterate(text)} readOnly />
      </p>
    </>
  );
}
