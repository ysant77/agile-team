// A check line that starts with the name of a check is shown as one row: the name alone in a code
// tag, then the rest of the line, from the colon on, as text in a box (src/frontend/verdict-section.js). The
// tests read such a row as one line: its two parts joined in order, with nothing added or trimmed.
// Components are known by name, as the render helpers of the tests know them; with no Code
// component the tag is a Text (src/frontend/kit.js).

export const CHECK_ID = /^[a-z][a-z0-9_]*$/;

const nameOf = (x) => (typeof x?.type === 'function' ? x.type.name : null);

// The joined text of a tag row element, or null when the element is not one.
export function tagRowText(el) {
  if (nameOf(el) !== 'Inline') return null;
  const kids = el.props?.children;
  if (!Array.isArray(kids) || kids.length !== 2) return null;
  const [tag, box] = kids;
  const rest = box?.props?.children;
  if (!['Code', 'Text'].includes(nameOf(tag)) || !['Box', 'Stack'].includes(nameOf(box)) || nameOf(rest) !== 'Text') return null;
  const [id, after] = [tag.props?.children, rest.props?.children];
  if (typeof id !== 'string' || typeof after !== 'string') return null;
  if (!CHECK_ID.test(id) || !after.startsWith(': ')) return null;
  return id + after;
}
