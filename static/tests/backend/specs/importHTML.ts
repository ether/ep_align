'use strict';

const assert = require('assert').strict;
const common = require('ep_etherpad-lite/tests/backend/common');
const padManager = require('ep_etherpad-lite/node/db/PadManager');
const {setPadHTML} = require('ep_etherpad-lite/node/utils/ImportHtml');
const {getPadHTML} = require('ep_etherpad-lite/node/utils/ExportHtml');
const randomString = require('ep_etherpad-lite/static/js/pad_utils').randomString;

describe('import alignment from HTML', function () {
  before(async function () { await common.init(); });

  const center = (text: string) => `<p style='text-align:center'>${text}</p>`;

  const importAndExport = async (html: string) => {
    const pad = await padManager.getPad(randomString(10), '\n');
    await setPadHTML(pad, `<html><body>${html}</body></html>`);
    // ep_headings2 keeps the heading if it is installed.
    return (await getPadHTML(pad)).replace(/<\/?h1>/g, '').replace(/(<br>)+$/, '<br>');
  };

  for (const [what, html, expected] of [
    ['a list', '<ul><li>one</li></ul><p>end</p>', '<ul class="bullet"><li>one</ul>end<br>'],
    ['a blank line', '<p></p><p>end</p>', '<br>end<br>'],
    ['a heading', '<h1>two</h1><p>end</p>', 'two<br>end<br>'],
    ['text', 'end', 'end<br>'],
  ]) {
    it(`does not align ${what} after an aligned paragraph`, async function () {
      assert.equal(await importAndExport(center('Title') + html),
          `${center('Title')}<br>${expected}`);
    });
  }

  it('goes back to the alignment around an aligned element', async function () {
    assert.equal(
        await importAndExport('<center>one<p style="text-align:right">two</p>three</center>'),
        `${center('one')}<br><p style='text-align:right'>two</p><br>${center('three')}<br>`);
  });
});
