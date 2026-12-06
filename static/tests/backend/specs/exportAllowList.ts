'use strict';

// Regression: the align line attribute is user-controlled (any pad editor
// can set it to an arbitrary string through the socket) and was written
// verbatim into a style attribute in exported HTML.

import {init, generateJWTToken} from 'ep_etherpad-lite/tests/backend/common';
import {randomString} from 'ep_etherpad-lite/static/js/pad_utils';

const padManager = require('ep_etherpad-lite/node/db/PadManager');
const Changeset = require('ep_etherpad-lite/static/js/Changeset');

let agent: any;

// Creates a pad whose first line carries align=<value>.
const padWithAlign = async (value: string) => {
  const padID = `export_${randomString(8)}`;
  const pad = await padManager.getPad(padID, 'hello\n');
  const authorId = 'a.exportregression';
  const cs = Changeset.makeSplice(pad.text(), 0, 0, '*', [
    ['author', authorId], ['lmkr', '1'], ['insertorder', 'first'], ['align', value],
  ], pad.pool);
  await pad.appendRevision(cs, authorId);
  return padID;
};

const getHTML = async (padID: string) => {
  const res = await agent.get(`/api/1/getHTML?padID=${padID}`)
      .set('Authorization', await generateJWTToken())
      .expect(200);
  return res.body.data.html as string;
};

describe('ep_align - crafted align attribute in HTML export', function () {
  before(async function () { agent = await init(); });

  for (const align of ['left', 'center', 'right', 'justify']) {
    it(`still exports align=${align}`, async function () {
      const html = await getHTML(await padWithAlign(align));
      if (!html.includes(`<p style='text-align:${align}'>hello</p>`)) {
        throw new Error(`expected text-align:${align}, got: ${html}`);
      }
    });
  }

  for (const payload of [
    "x'><img src=x onerror=alert(1)>",
    "left' onmouseover='alert(1)",
    'center;background:url(javascript:alert(1))',
  ]) {
    it(`does not emit align=${JSON.stringify(payload)}`, async function () {
      const html = await getHTML(await padWithAlign(payload));
      if (html.includes('onerror') || html.includes('onmouseover') ||
          html.includes('javascript:') || html.includes('text-align')) {
        throw new Error(`crafted align leaked into export: ${html}`);
      }
      if (!html.includes('hello')) throw new Error(`line text missing: ${html}`);
      if (html.includes('*hello')) throw new Error(`line marker left in export: ${html}`);
    });
  }
});
