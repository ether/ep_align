'use strict';

const Changeset = require('ep_etherpad-lite/static/js/Changeset');
const settings = require('ep_etherpad-lite/node/utils/Settings');
const {template} = require('ep_plugin_helpers');

const TOOLBAR_BUTTONS = ['alignLeft', 'alignJustify', 'alignCenter', 'alignRight'];

exports.eejsBlock_editbarMenuLeft = template('ep_align/templates/editbarButtons.ejs', {
  skip: (args) => {
    if (args.renderContext.isReadOnly) return true;
    if (!settings.toolbar) return false;
    const serialized = JSON.stringify(settings.toolbar);
    return TOOLBAR_BUTTONS.some((b) => serialized.indexOf(b) > -1);
  },
});

// ep_file_menu_toolbar: paragraph formatting group of the Format menu. The
// entries reuse the '.ep_align' click handler the editbar buttons already
// bind, so they work wherever the toolbar buttons do.
exports.eejsBlock_dd_format_block = template('ep_align/templates/fileMenu.ejs');

// The align attribute comes from the pad and can be any string; only these
// values are ever written into exported HTML.
const ALIGNMENTS = ['left', 'center', 'right', 'justify'];

const _analyzeLine = (alineAttrs, apool) => {
  let alignment = null;
  if (alineAttrs) {
    const opIter = Changeset.opIterator(alineAttrs);
    if (opIter.hasNext()) {
      const op = opIter.next();
      alignment = Changeset.opAttributeValue(op, 'align', apool);
    }
  }
  return alignment;
};

// line, apool, attribLine, text
exports.getLineHTMLForExport = async (hookName, context) => {
  const align = _analyzeLine(context.attribLine, context.apool);
  if (!align) return;
  // The line marker belongs to any line with an align attribute, whether or
  // not the value itself is one we export.
  if (context.text.indexOf('*') === 0) {
    context.lineContent = context.lineContent.replace('*', '');
  }
  if (ALIGNMENTS.includes(align)) {
    const heading = context.lineContent.match(/<h([1-6])([^>]+)?>/);

    if (heading) {
      if (heading.indexOf('style=') === -1) {
        context.lineContent = context.lineContent.replace('>', ` style='text-align:${align}'>`);
      } else {
        context.lineContent = context.lineContent.replace('style=', `style='text-align:${align} `);
      }
    } else {
      context.lineContent =
        `<p style='text-align:${align}'>${context.lineContent}</p>`;
    }
    return context.lineContent;
  }
};

// Word's names for the alignments we support. Left is the default, so it needs no style.
const DOCX_ALIGNMENTS = new Map([
  ['center', 'center'],
  ['right', 'right'],
  ['end', 'right'],
  ['both', 'justify'],
  ['justify', 'justify'],
  ['distribute', 'justify'],
]);

// Etherpad's own .docx import: collectContentPre reads the styles returned here
exports.importDocxParagraphStyles = (hookName, {paragraphs}) => paragraphs
    .filter(({alignment}) => DOCX_ALIGNMENTS.has(alignment))
    .map(({index, alignment}) => ({
      index,
      styles: {'text-align': DOCX_ALIGNMENTS.get(alignment)},
    }));

exports.padInitToolbar = (hookName, args, cb) => {
  const toolbar = args.toolbar;

  const alignLeftButton = toolbar.button({
    command: 'alignLeft',
    localizationId: 'ep_align.toolbar.left.title',
    class: 'buttonicon buttonicon-align-left ep_align ep_align_left',
  });

  const alignCenterButton = toolbar.button({
    command: 'alignCenter',
    localizationId: 'ep_align.toolbar.center.title',
    class: 'buttonicon buttonicon-align-center ep_align ep_align_center',
  });

  const alignJustifyButton = toolbar.button({
    command: 'alignJustify',
    localizationId: 'ep_align.toolbar.justify.title',
    class: 'buttonicon buttonicon-align-justify ep_align ep_align_justify',
  });

  const alignRightButton = toolbar.button({
    command: 'alignRight',
    localizationId: 'ep_align.toolbar.right.title',
    class: 'buttonicon buttonicon-align-right ep_align ep_align_right',
  });

  toolbar.registerButton('alignLeft', alignLeftButton);
  toolbar.registerButton('alignCenter', alignCenterButton);
  toolbar.registerButton('alignJustify', alignJustifyButton);
  toolbar.registerButton('alignRight', alignRightButton);

  return cb();
};
