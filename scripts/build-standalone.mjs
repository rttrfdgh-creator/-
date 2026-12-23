import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { build } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.resolve(rootDir, 'standalone');
const tmpDir = path.resolve(rootDir, '.standalone-tmp');

// Convert the two local image assets referenced by the app into base64 data URIs
// so the exported index.html works 100% standalone on GitHub Pages or file://
const moeLogoPath = path.resolve(rootDir, 'public/moe-logo.png');
const visionBannerPath = path.resolve(
  rootDir,
  'src/assets/images/vision_2030_banner_1797622676849.jpg',
);
const visionPortraitPath = path.resolve(
  rootDir,
  'public/assets/aistudio/IMG_0901_47c8cb96.jpeg',
);

const moeLogoDataUrl = `data:image/png;base64,${fs.readFileSync(moeLogoPath).toString('base64')}`;
const visionBannerDataUrl = `data:image/jpeg;base64,${fs.readFileSync(visionBannerPath).toString('base64')}`;
const visionPortraitDataUrl = `data:image/jpeg;base64,${fs.readFileSync(visionPortraitPath).toString('base64')}`;

const assetMap = new Map([
  ['/moe-logo.png', moeLogoDataUrl],
  ['/src/assets/images/vision_2030_banner_1797622676849.jpg', visionBannerDataUrl],
  ['/assets/aistudio/IMG_0901_47c8cb96.jpeg', visionPortraitDataUrl],
]);

/**
 * Replaces exact quoted references to local assets inside src/ modules
 * with inlined base64 data URIs, keeping the original source files untouched.
 */
function inlineLocalAssetsPlugin() {
  return {
    name: 'inline-local-assets',
    enforce: 'pre',
    transform(code, id) {
      if (!id.includes(`${path.sep}src${path.sep}`) && !id.endsWith('.html')) {
        return null;
      }
      if (id.includes('node_modules')) return null;

      let updated = code;
      let changed = false;

      // Deduplicate /moe-logo.png into a single global constant defined once in index.html
      // Handle JSX attributes (src="/moe-logo.png") first before generic quoted strings
      if (id.endsWith('.tsx') || id.endsWith('.jsx')) {
        for (const quote of ["'", '"']) {
          const jsxAttr = `src=${quote}/moe-logo.png${quote}`;
          if (updated.includes(jsxAttr)) {
            updated = updated.split(jsxAttr).join('src={globalThis.__MOE_LOGO__}');
            changed = true;
          }
          for (const [assetPath, dataUrl] of assetMap.entries()) {
            if (assetPath === '/moe-logo.png') continue;
            const jsxAssetAttr = `src=${quote}${assetPath}${quote}`;
            if (updated.includes(jsxAssetAttr)) {
              updated = updated.split(jsxAssetAttr).join(`src={${quote}${dataUrl}${quote}}`);
              changed = true;
            }
          }
        }
      }

      for (const quote of ["'", '"']) {
        const moeTarget = `${quote}/moe-logo.png${quote}`;
        if (updated.includes(moeTarget)) {
          updated = updated.split(moeTarget).join('globalThis.__MOE_LOGO__');
          changed = true;
        }
        for (const [assetPath, dataUrl] of assetMap.entries()) {
          if (assetPath === '/moe-logo.png') continue;
          const target = `${quote}${assetPath}${quote}`;
          if (updated.includes(target)) {
            updated = updated.split(target).join(`${quote}${dataUrl}${quote}`);
            changed = true;
          }
        }
      }

      return changed ? { code: updated, map: null } : null;
    },
  };
}

/**
 * Safely embeds JS inside an inline <script> tag by escaping closing </script>
 * sequences and HTML comment openers that browsers treat specially.
 */
function escapeInlineScript(js) {
  return js
    .replace(/<\/script/gi, '<\\/script')
    .replace(/<!--/g, '<\\!--');
}

/**
 * Safely embeds CSS inside an inline <style> tag.
 */
function escapeInlineStyle(css) {
  return css.replace(/<\/style/gi, '<\\/style');
}

async function run() {
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  process.env.NODE_ENV = 'production';
  console.log('Building single-file production bundle with Vite...');

  const result = await build({
    root: rootDir,
    configFile: false,
    mode: 'production',
    base: './',
    logLevel: 'info',
    plugins: [
      inlineLocalAssetsPlugin(),
      react(),
      tailwindcss(),
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': rootDir,
      },
    },
    build: {
      outDir: tmpDir,
      emptyOutDir: true,
      copyPublicDir: false,
      assetsInlineLimit: 100_000_000,
      cssCodeSplit: false,
      chunkSizeWarningLimit: 10_000,
      minify: 'esbuild',
      target: 'es2020',
      rollupOptions: {
        output: {
          format: 'iife',
          name: 'MasteryJourneyApp',
          codeSplitting: false,
          entryFileNames: 'bundle.js',
          assetFileNames: 'bundle[extname]',
        },
      },
    },
  });

  // Collect emitted JS and CSS from output directory
  const files = fs.readdirSync(tmpDir);
  console.log('Emitted temp files:', files);

  const jsFile = files.find((f) => f.endsWith('.js'));
  const cssFiles = files.filter((f) => f.endsWith('.css'));

  if (!jsFile) {
    throw new Error('No JavaScript bundle was emitted by Vite.');
  }

  // Ensure no unexpected external chunk files remain
  const extraJs = files.filter((f) => f.endsWith('.js') && f !== jsFile);
  if (extraJs.length > 0) {
    throw new Error(`Unexpected extra JS chunks emitted: ${extraJs.join(', ')}`);
  }

  const jsCode = fs.readFileSync(path.join(tmpDir, jsFile), 'utf8');
  const cssCode = cssFiles
    .map((f) => fs.readFileSync(path.join(tmpDir, f), 'utf8'))
    .join('\n');

  // Read the built HTML template (keeps meta tags, title, lang="ar", dir="rtl", fonts)
  let html = fs.readFileSync(path.join(tmpDir, 'index.html'), 'utf8');

  // Remove any external <script ... src="..."> and <link rel="stylesheet" ...>
  html = html.replace(/<script\b[^>]*\bsrc="[^"]*"[^>]*><\/script>\s*/gi, '');
  html = html.replace(/<link\b[^>]*\brel="modulepreload"[^>]*>\s*/gi, '');
  html = html.replace(/<link\b[^>]*\brel="stylesheet"[^>]*href="(?!https?:\/\/)[^"]*"[^>]*>\s*/gi, '');

  // Ensure inline favicon uses MOE logo so browsers never log a 404 for favicon.ico
  const faviconTag = `    <link rel="icon" type="image/png" href="${moeLogoDataUrl}" />\n`;
  // Inject CSS right before </head>
  const styleBlock = `    <style>\n${escapeInlineStyle(cssCode)}\n    </style>\n`;
  if (!html.includes('</head>')) {
    throw new Error('Missing </head> in built HTML.');
  }
  html = html.replace('</head>', () => `${faviconTag}${styleBlock}  </head>`);

  // Inject single global asset constant + JS bundle right before </body>
  const bootstrapCode = `globalThis.__MOE_LOGO__=${JSON.stringify(moeLogoDataUrl)};\n`;
  const scriptBlock = `    <script>\n${escapeInlineScript(bootstrapCode + jsCode)}\n    </script>\n`;
  if (!html.includes('</body>')) {
    throw new Error('Missing </body> in built HTML.');
  }
  html = html.replace('</body>', () => `${scriptBlock}  </body>`);

  // Remove the tiny fallback/unused result variable reference warnings
  void result;

  // Replace any accidental leftover uninlined references in HTML metadata/body
  for (const [assetPath, dataUrl] of assetMap.entries()) {
    if (html.includes(assetPath)) {
      console.warn(`Warning: leftover reference to ${assetPath} found in HTML/JS — replacing.`);
      html = html.split(assetPath).join(dataUrl);
    }
  }

  const outFile = path.join(outDir, 'index.html');
  fs.writeFileSync(outFile, html, 'utf8');

  // Clean up temp dir
  fs.rmSync(tmpDir, { recursive: true, force: true });

  const stats = fs.statSync(outFile);
  console.log(`SUCCESS: Wrote ${outFile}`);
  console.log(`  Total HTML size: ${(stats.size / (1024 * 1024)).toFixed(2)} MB (${stats.size} bytes)`);
  console.log(`  CSS size: ${(cssCode.length / 1024).toFixed(1)} KB`);
  console.log(`  JS size: ${(jsCode.length / (1024 * 1024)).toFixed(2)} MB`);
}

run().catch((err) => {
  console.error('Standalone build failed:', err);
  process.exit(1);
});
