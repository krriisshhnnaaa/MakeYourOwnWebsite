/**
 * Reads an image File into a Base64 Data URL string.
 * Returns an empty string when no file is provided.
 */
export function readFileAsDataURL(file) {
  if (!file) {
    return Promise.resolve("");
  }

  if (!file.type || !file.type.startsWith("image/")) {
    return Promise.reject(new Error("Please upload a valid image file (PNG, JPG, WebP, etc.)."));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("Failed to read the uploaded photo."));
    reader.readAsDataURL(file);
  });
}

/**
 * Normalizes and validates a LinkedIn URL so only http(s) links or "#" are emitted.
 */
export function normalizeLinkedinUrl(rawValue) {
  const trimmed = (rawValue || "").trim();
  if (!trimmed) {
    return "#";
  }

  const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("Please enter a valid LinkedIn URL (for example, https://linkedin.com/in/your-name).");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("LinkedIn link must use http:// or https://.");
  }

  return parsed.toString();
}

/**
 * Collects validated user inputs into the JSON payload consumed by the template parser.
 */
export function buildUserConfig({ name, title, info, linkedin, photoDataUrl }) {
  const cleanName = (name || "").trim();
  const cleanTitle = (title || "").trim();
  const cleanInfo = (info || "").trim();

  if (!cleanName) {
    throw new Error("Please enter your name.");
  }

  if (!cleanInfo) {
    throw new Error("Please enter your basic info / bio.");
  }

  return {
    User_Title: cleanTitle || `${cleanName} | Portfolio`,
    User_Name: cleanName,
    User_info: cleanInfo,
    Linkedin_link: normalizeLinkedinUrl(linkedin),
    User_photo: photoDataUrl || "",
  };
}

/**
 * Formats the JSON config for UI inspection without flooding the view with raw base64 bytes.
 */
export function formatConfigPreview(config) {
  const photo = config.User_photo || "";
  const previewPhoto =
    photo.length > 84
      ? `${photo.slice(0, 48)}... [truncated, ${photo.length} chars]`
      : photo;

  return JSON.stringify(
    {
      ...config,
      User_photo: previewPhoto,
    },
    null,
    2
  );
}
