'use strict';

const fs = require('node:fs');
const path = require('node:path');

if (typeof hexo === 'undefined' || !hexo.extend) {
  throw new Error('hexo-game-ratings must be loaded by Hexo');
}

require('./lib/steam')(hexo);
require('./lib/store')(hexo);

const styles = fs.readFileSync(path.join(__dirname, 'assets', 'game-ratings.css'), 'utf8');
const styleTag = '<style data-hexo-game-ratings="inline">' + styles + '</style>';

// Keep the standalone CSS route for existing installations, custom themes and
// sites with a Content Security Policy that disallows inline styles.
hexo.extend.generator.register('hexo-game-ratings-css', () => ({
  path: 'css/hexo-game-ratings.css',
  data: styles
}));

const externalOnly = (hexo.config.game_ratings || {}).inline_css === false;
if (externalOnly) {
  // All page types, including the homepage: PJAX may keep the original head.
  hexo.extend.injector.register('head_end', () => {
    const configuredRoot = String(hexo.config.root || '/');
    const root = '/' + configuredRoot.replace(/^\/+|\/+$/g, '');
    const href = (root === '/' ? '/' : root + '/') + 'css/hexo-game-ratings.css';
    return '<link rel="stylesheet" href="' + href + '">';
  });
} else {
  // Attach the styles to the actual rendered card, rather than to <head>.
  // Butterfly's PJAX replaces #body-wrap but not stylesheet links in the head.
  // Bundling CSS with the final page also eliminates a separate request and
  // mismatches between cached HTML and CSS after a new deployment.
  // Operate on complete HTML documents, not Markdown fragments or feed content.
  hexo.extend.filter.register('after_render:html', function (html) {
    if (typeof html !== 'string' || !/<body(?:\s|>)/i.test(html)) return html;
    if (html.includes('data-hexo-game-ratings="inline"')) return html;
    const card = /<section\b[^>]*\bclass="steam-review-card(?:\s[^"]*)?"[^>]*>/i;
    return html.replace(card, opening => opening + styleTag);
  }, 100);
}
