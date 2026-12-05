const TEMPLATE_PATHS = {
  html: "templates/template.html",
  css: "templates/template.css",
  js: "templates/template.js",
};

/**
 * Escapes HTML special characters so user input cannot inject markup or break attributes.
 */
export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function resolvePhotoSrc(photoDataUrl) {
  if (typeof photoDataUrl === "string" && photoDataUrl.startsWith("data:image/")) {
    return photoDataUrl;
  }
  // Falling back to photo.png lets the template's onerror handler reveal its placeholder cleanly.
  return "photo.png";
}

/**
 * Parses template.html with user JSON values and rewrites linked asset filenames
 * to styles.css and scripts.js for the exported site.
 */
export function parseTemplateHtml(templateHtml, config) {
  const replacements = {
    "{{User_Title}}": escapeHtml(config.User_Title),
    "{{User_Name}}": escapeHtml(config.User_Name),
    "{{User_info}}": escapeHtml(config.User_info),
    "{{Linkedin_link}}": escapeHtml(config.Linkedin_link),
    "{{User_photo}}": escapeHtml(resolvePhotoSrc(config.User_photo)),
    'href="template.css"': 'href="styles.css"',
    'src="template.js"': 'src="scripts.js"',
  };

  let output = templateHtml;
  for (const [token, replacement] of Object.entries(replacements)) {
    output = output.replaceAll(token, replacement);
  }
  return output;
}

async function fetchTemplateFile(path) {
  let response;
  try {
    response = await fetch(path, { cache: "no-store" });
  } catch (err) {
    if (window.location.protocol === "file:") {
      throw new Error(
        "Cannot load template files over file://. Please serve this folder via a local HTTP server (for example: python3 -m http.server)."
      );
    }
    throw new Error(`Unable to load ${path}: ${err.message}`);
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch ${path} (HTTP ${response.status}).`);
  }

  return response.text();
}

/**
 * Loads template.html, template.css, and template.js and builds the final
 * index.html, styles.css, and scripts.js file payloads.
 */
export async function generateWebsiteFiles(config) {
  const [templateHtml, templateCss, templateJs] = await Promise.all([
    fetchTemplateFile(TEMPLATE_PATHS.html),
    fetchTemplateFile(TEMPLATE_PATHS.css),
    fetchTemplateFile(TEMPLATE_PATHS.js),
  ]);

  const generatedHtml = parseTemplateHtml(templateHtml, config);

  return [
    {
      filename: "index.html",
      content: generatedHtml,
      mimeType: "text/html;charset=utf-8",
    },
    {
      filename: "styles.css",
      content: templateCss,
      mimeType: "text/css;charset=utf-8",
    },
    {
      filename: "scripts.js",
      content: templateJs,
      mimeType: "application/javascript;charset=utf-8",
    },
  ];
}
