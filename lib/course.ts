/**
 * Returns a safe, self-contained MDX snippet for the public course preview.
 * Content can mark the cut with `<!-- preview-end -->`; otherwise we take whole
 * paragraphs until the character budget is reached, so the MDX never breaks
 * mid-tag.
 */
export function previewMdx(content: string, maxChars = 1400): string {
  const marker = content.indexOf("<!-- preview-end -->");
  if (marker >= 0) return content.slice(0, marker).trim();

  const paragraphs = content.split(/\n{2,}/);
  let out = "";

  for (const paragraph of paragraphs) {
    if (out.length + paragraph.length > maxChars) break;
    out += `${paragraph}\n\n`;
  }

  return (out || content).trim();
}

/**
 * Full lesson text for a member. The authoring marker is an HTML comment, which MDX
 * cannot parse, so it is stripped before compiling.
 */
export function fullMdx(content: string): string {
  return content.replace(/<!--\s*preview-end\s*-->/g, "").trim();
}
