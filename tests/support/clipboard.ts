// Shared by tests/e2e/copy.spec.ts and the verify-latinizator drive.mjs, which imports this file
// through Node's type stripping. Keep to erasable syntax and `import type`.
import type { BrowserContext, Locator, Page } from "@playwright/test";

export type ClipboardStub = "bothWork" | "noClipboardApi" | "writeTextRejects" | "bothFail";
export type Copy = { via: "writeText" | "execCommand"; text: string };

// Headless WebKit cannot paste, so its proof is the string each copy path received.
export function stubClipboard(mode: ClipboardStub): void {
  const copies: Copy[] = [];
  (window as unknown as { __copies: Copy[] }).__copies = copies;

  if (mode === "noClipboardApi") {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
  } else if (navigator.clipboard) {
    const writeText = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = (text: string) => {
      if (mode !== "bothWork") return Promise.reject(new DOMException("stubbed", "NotAllowedError"));
      copies.push({ via: "writeText", text });
      return writeText(text);
    };
  }

  const execCommand = document.execCommand.bind(document);
  document.execCommand = (command: string, ...rest: [boolean?, string?]) => {
    if (command !== "copy") return execCommand(command, ...rest);
    if (mode === "bothFail") return false;
    const box = document.activeElement;
    const selected =
      box instanceof HTMLTextAreaElement || box instanceof HTMLInputElement
        ? box.value.slice(box.selectionStart ?? 0, box.selectionEnd ?? 0)
        : String(document.getSelection());
    copies.push({ via: "execCommand", text: selected });
    return execCommand(command, ...rest);
  };
}

// Chrome lets a click write to the clipboard, but Playwright's Chromium denies it unless granted.
// WebKit has no such permission and lets the click write.
export async function allowClipboardWrite(context: BrowserContext): Promise<void> {
  if (context.browser()?.browserType().name() === "chromium") await context.grantPermissions(["clipboard-write"]);
}

export function readCopies(page: Page): Promise<Copy[]> {
  return page.evaluate(() => (window as unknown as { __copies: Copy[] }).__copies);
}

export function timeClickToStatus(): void {
  const samples: number[] = [];
  (window as unknown as { __clickToStatus: number[] }).__clickToStatus = samples;
  let clickedAt: number | undefined;
  document.addEventListener(
    "click",
    (event) => {
      if ((event.target as Element).closest("button")) clickedAt = event.timeStamp;
    },
    true,
  );
  const status = document.querySelector('[aria-live="polite"]')!;
  new MutationObserver(() => {
    if (clickedAt !== undefined && status.textContent) {
      samples.push(performance.now() - clickedAt);
      clickedAt = undefined;
    }
  }).observe(status, { childList: true, characterData: true, subtree: true });
}

export function readClickToStatus(page: Page): Promise<number[]> {
  return page.evaluate(() => (window as unknown as { __clickToStatus: number[] }).__clickToStatus);
}

export async function plantSentinel(box: Locator, sentinel: string): Promise<string> {
  await box.fill(sentinel);
  await box.press("ControlOrMeta+A");
  await box.press("ControlOrMeta+C");
  return pasteInto(box);
}

// Windows clipboards give \r\n for line breaks.
export async function pasteInto(box: Locator): Promise<string> {
  await box.fill("");
  await box.press("ControlOrMeta+V");
  return (await box.inputValue()).replaceAll("\r\n", "\n");
}
