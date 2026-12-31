'use strict';

const tags = ['left', 'center', 'justify', 'right'];

// Match `text-align: <value>` in a CSS style attribute. The leading
// boundary keeps us from accidentally matching `vertical-align` etc.
const STYLE_TEXT_ALIGN_RE = /(?:^|;|\s)text-align\s*:\s*(left|center|right|justify)\b/i;

// The alignment an element sets, either with its tag or with its style. The style is
// what Etherpad's HTML export and its .docx import write on `<p>` and headings.
const alignmentOf = ({tname, styl}) => {
  const m = STYLE_TEXT_ALIGN_RE.exec(styl || '');
  if (m) return m[1].toLowerCase();
  return tags.includes(tname) ? tname : null;
};

exports.collectContentPre = (hookName, context, cb) => {
  const {tname, state} = context;
  const {lineAttributes} = state;
  const alignment = alignmentOf(context);
  if (alignment) {
    // Remember the alignment around this element for collectContentPost.
    state.outerAlignments = state.outerAlignments || [];
    state.outerAlignments.push(lineAttributes.align);
    lineAttributes.align = alignment;
  } else if (tname === 'div' || tname === 'p') {
    delete lineAttributes.align;
  }
  return cb();
};

// Runs at the end of an element, on the server only. Without this, the alignment of a
// paragraph would also reach the list or the blank line that follows it.
exports.collectContentPost = (hookName, context, cb) => {
  const {outerAlignments, lineAttributes} = context.state;
  if (alignmentOf(context)) {
    const outer = outerAlignments.pop();
    if (outer) lineAttributes.align = outer;
    else delete lineAttributes.align;
  }
  return cb();
};
