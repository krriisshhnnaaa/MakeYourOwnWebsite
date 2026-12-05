import {
  buildUserConfig,
  formatConfigPreview,
  readFileAsDataURL,
} from "./state.js";
import { generateWebsiteFiles } from "./templateParser.js";
import {
  bindHoldButton,
  downloadFilesSequentially,
} from "./downloader.js";

const MIN_PREPARE_MS = 650;

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function initApp() {
  const form = document.getElementById("builderForm");
  const nameInput = document.getElementById("userName");
  const titleInput = document.getElementById("userTitle");
  const infoInput = document.getElementById("userInfo");
  const linkedinInput = document.getElementById("linkedinLink");
  const photoInput = document.getElementById("userPhoto");
  const dropzone = document.getElementById("photoDropzone");
  const photoPreviewBox = document.getElementById("photoPreviewBox");
  const photoPreviewImg = document.getElementById("photoPreviewImg");
  const photoFileName = document.getElementById("photoFileName");
  const clearPhotoBtn = document.getElementById("clearPhotoBtn");
  const generateBtn = document.getElementById("generateBtn");

  const statusBanner = document.getElementById("statusBanner");
  const statusText = document.getElementById("statusText");
  const errorBanner = document.getElementById("errorBanner");
  const errorText = document.getElementById("errorText");

  const outputPanel = document.getElementById("outputPanel");
  const outputIdleNote = document.getElementById("outputIdleNote");
  const jsonPreview = document.getElementById("jsonPreview");
  const downloadSection = document.getElementById("downloadSection");
  const holdDownloadBtn = document.getElementById("holdDownloadBtn");
  const holdBtnLabel = document.getElementById("holdBtnLabel");
  const downloadHint = document.getElementById("downloadHint");

  // Live portfolio specimen preview elements
  const specimenNavName = document.getElementById("specimenNavName");
  const specimenName = document.getElementById("specimenName");
  const specimenBio = document.getElementById("specimenBio");
  const specimenFooterName = document.getElementById("specimenFooterName");
  const specimenPhoto = document.getElementById("specimenPhoto");
  const specimenPlaceholder = document.getElementById("specimenPlaceholder");

  if (!form || !holdDownloadBtn) return;

  let selectedPhotoFile = null;
  let generatedFiles = null;
  let isGenerating = false;

  function syncSpecimenText() {
    const rawName = (nameInput.value || "").trim() || "Your Name";
    const rawBio =
      (infoInput.value || "").trim() ||
      "Short introduction about your work, craft, and background";

    if (specimenNavName) specimenNavName.textContent = rawName;
    if (specimenName) specimenName.textContent = rawName;
    if (specimenFooterName) specimenFooterName.textContent = rawName;
    if (specimenBio) specimenBio.textContent = rawBio;
  }

  function syncSpecimenPhoto(dataUrl) {
    if (!specimenPhoto || !specimenPlaceholder) return;
    if (dataUrl) {
      specimenPhoto.src = dataUrl;
      specimenPhoto.classList.remove("hidden");
      specimenPlaceholder.classList.add("hidden");
    } else {
      specimenPhoto.removeAttribute("src");
      specimenPhoto.classList.add("hidden");
      specimenPlaceholder.classList.remove("hidden");
    }
  }

  function showError(message) {
    errorText.textContent = message;
    errorBanner.classList.remove("hidden");
  }

  function hideError() {
    errorBanner.classList.add("hidden");
    errorText.textContent = "";
  }

  function showPreparing(message = "Preparing your website...") {
    statusText.textContent = message;
    statusBanner.classList.remove("hidden");
  }

  function hidePreparing() {
    statusBanner.classList.add("hidden");
  }

  function resetGeneratedState() {
    generatedFiles = null;
    downloadSection.classList.add("hidden");
    outputPanel.classList.add("hidden");
    if (outputIdleNote) {
      outputIdleNote.classList.remove("hidden");
    }
    downloadHint.textContent =
      "Press and hold for 1 second to download index.html, styles.css, and scripts.js";
  }

  function updatePhotoPreview(file) {
    selectedPhotoFile = file || null;
    resetGeneratedState();

    if (!selectedPhotoFile) {
      photoPreviewBox.classList.add("hidden");
      photoPreviewImg.removeAttribute("src");
      photoFileName.textContent = "";
      photoInput.value = "";
      syncSpecimenPhoto("");
      return;
    }

    if (!selectedPhotoFile.type || !selectedPhotoFile.type.startsWith("image/")) {
      showError("Please choose an image file (PNG, JPG, WebP, SVG, or GIF).");
      selectedPhotoFile = null;
      photoInput.value = "";
      syncSpecimenPhoto("");
      return;
    }

    hideError();
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        photoPreviewImg.src = reader.result;
        photoFileName.textContent = `${selectedPhotoFile.name} (${Math.max(
          1,
          Math.round(selectedPhotoFile.size / 1024)
        )} KB)`;
        photoPreviewBox.classList.remove("hidden");
        syncSpecimenPhoto(reader.result);
      }
    };
    reader.readAsDataURL(selectedPhotoFile);
  }

  // Sync specimen preview and invalidate stale build when form values change.
  [nameInput, titleInput, infoInput, linkedinInput].forEach((input) => {
    input.addEventListener("input", () => {
      hideError();
      syncSpecimenText();
      if (generatedFiles) {
        resetGeneratedState();
      }
    });
  });

  photoInput.addEventListener("change", () => {
    updatePhotoPreview(photoInput.files?.[0] || null);
  });

  clearPhotoBtn.addEventListener("click", () => {
    updatePhotoPreview(null);
  });

  // Drag-and-drop photo support
  ["dragenter", "dragover"].forEach((evt) => {
    dropzone.addEventListener(evt, (event) => {
      event.preventDefault();
      dropzone.classList.add("is-dragover");
    });
  });

  ["dragleave", "drop"].forEach((evt) => {
    dropzone.addEventListener(evt, (event) => {
      event.preventDefault();
      dropzone.classList.remove("is-dragover");
    });
  });

  dropzone.addEventListener("drop", (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      updatePhotoPreview(file);
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isGenerating) return;

    hideError();
    resetGeneratedState();
    isGenerating = true;
    generateBtn.disabled = true;
    generateBtn.classList.add("opacity-60", "cursor-not-allowed");
    showPreparing("Preparing your website...");

    const startedAt = performance.now();

    try {
      const photoDataUrl = await readFileAsDataURL(selectedPhotoFile);
      const config = buildUserConfig({
        name: nameInput.value,
        title: titleInput.value,
        info: infoInput.value,
        linkedin: linkedinInput.value,
        photoDataUrl,
      });

      const files = await generateWebsiteFiles(config);

      const elapsed = performance.now() - startedAt;
      if (elapsed < MIN_PREPARE_MS) {
        await wait(MIN_PREPARE_MS - elapsed);
      }

      generatedFiles = files;
      jsonPreview.textContent = formatConfigPreview(config);
      if (outputIdleNote) {
        outputIdleNote.classList.add("hidden");
      }
      outputPanel.classList.remove("hidden");
      downloadSection.classList.remove("hidden");
      holdBtnLabel.textContent = "Hold to download index.html, styles.css, scripts.js";
    } catch (error) {
      showError(error instanceof Error ? error.message : "Unable to prepare website files.");
    } finally {
      hidePreparing();
      isGenerating = false;
      generateBtn.disabled = false;
      generateBtn.classList.remove("opacity-60", "cursor-not-allowed");
    }
  });

  bindHoldButton(holdDownloadBtn, {
    durationMs: 1000,
    onProgress(ratio) {
      if (ratio > 0 && ratio < 1) {
        holdBtnLabel.textContent = `Keep holding · ${Math.round(ratio * 100)}%`;
      }
    },
    onCancel() {
      holdBtnLabel.textContent = "Hold to download index.html, styles.css, scripts.js";
    },
    async onComplete() {
      if (!generatedFiles) return;
      holdBtnLabel.textContent = "Downloading 3 files...";
      downloadHint.textContent =
        "Downloading index.html, styles.css, and scripts.js. Allow multiple downloads if your browser prompts.";
      await downloadFilesSequentially(generatedFiles, 200);
      holdBtnLabel.textContent = "Downloaded — hold again to re-download";
    },
  });

  syncSpecimenText();
}

document.addEventListener("DOMContentLoaded", initApp);
