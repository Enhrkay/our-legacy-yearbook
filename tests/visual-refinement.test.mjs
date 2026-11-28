import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css = readFileSync(new URL('../assets/styles.css', import.meta.url),'utf8');
const app = readFileSync(new URL('../assets/app.js', import.meta.url),'utf8');
const pdf = readFileSync(new URL('../assets/pdf-export.js', import.meta.url),'utf8');
test('luminous archive styling preserves full book and opening-page semantics',()=>{
 assert.match(css,/\.album-stage\.page-turn-forward:after/);
 assert.match(css,/\.book-page\.dedication/);
 assert.match(css,/\.print-intro:not\(\.print-ending\)/);
 assert.match(app,/THE OPENING NOTE/);
 assert.match(app,/page-turn-\$\{state\.albumTurn/);
});
test('the mobile one-page album is no longer hidden by last-child rule',()=>{
 assert.match(css,/\.album-stage \.book-page:only-child\{display:block/);
 assert.match(css,/\.album-stage \.album-cover-page:only-child\{display:flex/);
});
test('page-turn motion can be disabled by reduced-motion preference',()=>{
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(css,/page-turn-backward:after\{animation:none!important/);
});
test('PDF full-book permission check and one-page scholarship layout remain intact',()=>{
 assert.match(pdf,/Verified classmate access is required to export the complete yearbook/);
 assert.match(pdf,/function pageScholar\(/);
 assert.match(pdf,/pages\.push\(await raster\(ctx=>pageScholar/);
 assert.match(pdf,/const pages=\[await raster\(ctx=>pageScholar/);
 assert.match(pdf,/velvetSurface\(ctx\)/);
 assert.match(pdf,/vellumSurface\(ctx\)/);
});
