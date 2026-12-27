'use strict';

const assert = require('assert').strict;
const {importDocxParagraphStyles} = require('ep_align/index');

describe('import alignment from .docx', function () {
  it('returns the styles of every aligned paragraph', function () {
    const alignments =
        [null, 'center', 'left', 'right', 'both', 'start', 'end', 'distribute', 'justify', 'x'];
    const paragraphs = alignments.map((alignment, index) => ({index, styleName: null, alignment}));
    const hookName = 'importDocxParagraphStyles';
    assert.deepEqual(importDocxParagraphStyles(hookName, {paragraphs}), [
      {index: 1, styles: {'text-align': 'center'}},
      {index: 3, styles: {'text-align': 'right'}},
      {index: 4, styles: {'text-align': 'justify'}},
      {index: 6, styles: {'text-align': 'right'}},
      {index: 7, styles: {'text-align': 'justify'}},
      {index: 8, styles: {'text-align': 'justify'}},
    ]);
  });
});
