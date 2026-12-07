import { buildZipBlob } from "./zipBuilder.js";

const RESERVED_FOLDER_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function triggerBlobDownload(filename, blob) {
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function triggerSingleDownload({ filename, content, mimeType }) {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(filename, blob);
}

export function sanitizeFolderName(rawValue, fallback = "my-portfolio") {
  const cleaned = String(rawValue ?? "")
    .trim()
    .replace(/[\\/:*?"<>|\x00-\x1f]+/g, "-")
    .replace(/\.\.+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "");

  if (!cleaned) {
    return fallback;
  }

  return RESERVED_FOLDER_NAMES.test(cleaned) ? `${cleaned}-site` : cleaned;
}

export function suggestFolderName(userName) {
  const base = sanitizeFolderName(String(userName ?? "").toLowerCase(), "");
  if (!base) {
    return "my-portfolio";
  }
  return base.endsWith("-portfolio") ? base : `${base}-portfolio`;
}

export function supportsDirectoryPicker() {
  return typeof window !== "undefined" && typeof window.showDirectoryPicker === "function";
}

export async function pickDestinationDirectory() {
  if (!supportsDirectoryPicker()) {
    throw new Error(
      "Folder picker is unavailable in this browser. Your website will download as a .zip folder archive."
    );
  }

  try {
    return await window.showDirectoryPicker({ mode: "readwrite" });
  } catch (error) {
    if (error && error.name === "AbortError") {
      return null;
    }
    throw error;
  }
}

export async function saveFilesToDirectory(parentDirHandle, subfolderName, files) {
  const safeSubfolder = subfolderName ? sanitizeFolderName(subfolderName, "") : "";
  const targetDir = safeSubfolder
    ? await parentDirHandle.getDirectoryHandle(safeSubfolder, { create: true })
    : parentDirHandle;

  for (const file of files) {
    const fileHandle = await targetDir.getFileHandle(file.filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(file.content);
    await writable.close();
  }

  return {
    directoryName: parentDirHandle.name,
    subfolderName: safeSubfolder,
    count: files.length,
  };
}

export function downloadZipArchive(folderName, files) {
  const safeFolder = sanitizeFolderName(folderName, "my-portfolio");
  const zipBlob = buildZipBlob(
    files.map((file) => ({
      path: `${safeFolder}/${file.filename}`,
      content: file.content,
    }))
  );
  triggerBlobDownload(`${safeFolder}.zip`, zipBlob);
  return `${safeFolder}.zip`;
}

export async function downloadFilesSequentially(files, gapMs = 200) {
  for (let i = 0; i < files.length; i += 1) {
    triggerSingleDownload(files[i]);
    if (i < files.length - 1) {
      await wait(gapMs);
    }
  }
}

export function bindHoldButton(
  buttonEl,
  { durationMs = 1000, onProgress, onComplete, onCancel } = {}
) {
  let rafId = null;
  let holding = false;
  let completed = false;
  let startTime = 0;
  let activeKey = null;

  const progressBarEl = buttonEl.querySelector('[role="progressbar"]');

  function setProgress(ratio) {
    const clamped = Math.max(0, Math.min(1, ratio));
    buttonEl.style.setProperty("--hold-progress", clamped.toFixed(4));
    if (progressBarEl) {
      progressBarEl.setAttribute("aria-valuenow", String(Math.round(clamped * 100)));
    }
    if (typeof onProgress === "function") {
      onProgress(clamped);
    }
  }

  function resetVisualState() {
    buttonEl.classList.remove("is-holding", "is-complete");
    setProgress(0);
  }

  function stopFrameLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function cancelHold() {
    if (!holding) return;
    holding = false;
    activeKey = null;
    stopFrameLoop();
    resetVisualState();
    if (!completed && typeof onCancel === "function") {
      onCancel();
    }
  }

  function tick(now) {
    if (!holding) return;
    const elapsed = now - startTime;
    const progress = elapsed / durationMs;

    if (progress >= 1) {
      holding = false;
      completed = true;
      activeKey = null;
      stopFrameLoop();
      buttonEl.classList.remove("is-holding");
      buttonEl.classList.add("is-complete");
      setProgress(1);

      Promise.resolve(typeof onComplete === "function" ? onComplete() : undefined).finally(() => {
        window.setTimeout(() => {
          completed = false;
          resetVisualState();
        }, 900);
      });
      return;
    }

    setProgress(progress);
    rafId = window.requestAnimationFrame(tick);
  }

  function startHold() {
    if (holding || completed || buttonEl.disabled) return;
    holding = true;
    startTime = performance.now();
    buttonEl.classList.remove("is-complete");
    buttonEl.classList.add("is-holding");
    rafId = window.requestAnimationFrame(tick);
  }

  function onPointerDown(event) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    buttonEl.focus();
    startHold();
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      activeKey = event.key;
      startHold();
    }
  }

  function onKeyUp(event) {
    if (activeKey && event.key === activeKey) {
      cancelHold();
    }
  }

  function onContextMenu(event) {
    if (holding) {
      event.preventDefault();
    }
  }

  buttonEl.addEventListener("pointerdown", onPointerDown);
  buttonEl.addEventListener("pointerup", cancelHold);
  buttonEl.addEventListener("pointerleave", cancelHold);
  buttonEl.addEventListener("pointercancel", cancelHold);
  buttonEl.addEventListener("keydown", onKeyDown);
  buttonEl.addEventListener("keyup", onKeyUp);
  buttonEl.addEventListener("blur", cancelHold);
  buttonEl.addEventListener("contextmenu", onContextMenu);

  return () => {
    stopFrameLoop();
    buttonEl.removeEventListener("pointerdown", onPointerDown);
    buttonEl.removeEventListener("pointerup", cancelHold);
    buttonEl.removeEventListener("pointerleave", cancelHold);
    buttonEl.removeEventListener("pointercancel", cancelHold);
    buttonEl.removeEventListener("keydown", onKeyDown);
    buttonEl.removeEventListener("keyup", onKeyUp);
    buttonEl.removeEventListener("blur", cancelHold);
    buttonEl.removeEventListener("contextmenu", onContextMenu);
  };
}
