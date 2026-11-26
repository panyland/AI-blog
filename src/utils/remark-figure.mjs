// Remark plugins for posts.

/** A standalone image with a title, ![alt](./x.svg "Caption"), becomes <figure> with a <figcaption>. */
export function remarkFigure() {
  return (tree) => {
    walk(tree, (node) => {
      if (node.type !== 'paragraph' || node.children.length !== 1) return;
      const [image] = node.children;
      if (image.type !== 'image' || !image.title) return;
      const caption = image.title;
      image.title = null;
      node.data = { hName: 'figure' };
      node.children = [
        image,
        { type: 'paragraph', data: { hName: 'figcaption' }, children: [{ type: 'text', value: caption }] },
      ];
    });
  };
}

const PLACEHOLDER = /\[\[(?:math|table|code|plot|fig)\b[^\]\n]*\]\]/;

/** Fail the build if a published post still has an unfilled /fill placeholder. Drafts may have them. */
export function remarkNoPlaceholders() {
  return (_tree, file) => {
    if (file.data.astro?.frontmatter?.draft) return;
    // Placeholders inside code or comments are examples, not work left to do.
    const prose = String(file.value)
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`[^`\n]*`/g, '')
      .replace(/<!--[\s\S]*?-->/g, '');
    const found = prose.match(PLACEHOLDER);
    if (found) {
      throw new Error(`${file.path}: unfilled placeholder ${found[0]}. Run /fill, or set draft: true.`);
    }
  };
}

function walk(node, visit) {
  visit(node);
  for (const child of node.children ?? []) walk(child, visit);
}
