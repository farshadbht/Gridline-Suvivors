#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const MARKER = 'GRIDLINE_IMMERSIVE_FULLSCREEN_PATCH_V2';
const REQUIRED_IMPORTS = [
  'android.os.Build',
  'android.os.Bundle',
  'android.view.WindowManager',
  'androidx.core.view.WindowCompat',
  'androidx.core.view.WindowInsetsCompat',
  'androidx.core.view.WindowInsetsControllerCompat',
];

const REQUIRED_CONFIG_CHANGES = [
  'orientation',
  'keyboardHidden',
  'keyboard',
  'screenSize',
  'locale',
  'smallestScreenSize',
  'screenLayout',
  'uiMode',
  'density',
];

const REQUIRED_STYLE_ITEMS = [
  {
    name: 'android:windowFullscreen',
    xml: '<item name="android:windowFullscreen">true</item>',
  },
  {
    name: 'android:windowLayoutInDisplayCutoutMode',
    xml: '<item name="android:windowLayoutInDisplayCutoutMode" tools:targetApi="p">shortEdges</item>',
  },
  {
    name: 'android:statusBarColor',
    xml: '<item name="android:statusBarColor">@android:color/transparent</item>',
  },
  {
    name: 'android:navigationBarColor',
    xml: '<item name="android:navigationBarColor">@android:color/transparent</item>',
  },
  {
    name: 'android:enforceStatusBarContrast',
    xml: '<item name="android:enforceStatusBarContrast" tools:targetApi="q">false</item>',
  },
  {
    name: 'android:enforceNavigationBarContrast',
    xml: '<item name="android:enforceNavigationBarContrast" tools:targetApi="q">false</item>',
  },
  {
    name: 'android:windowContentOverlay',
    xml: '<item name="android:windowContentOverlay">@null</item>',
  },
  {
    name: 'android:windowDrawsSystemBarBackgrounds',
    xml: '<item name="android:windowDrawsSystemBarBackgrounds">true</item>',
  },
  {
    name: 'android:windowBackground',
    xml: '<item name="android:windowBackground">#000000</item>',
  },
];

function findFileRecursive(dir, targetNames) {
  if (!fs.existsSync(dir)) return null;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isFile() && targetNames.includes(entry.name)) {
      return full;
    }
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const found = findFileRecursive(path.join(dir, entry.name), targetNames);
      if (found) return found;
    }
  }
  return null;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function ensureImports(source, isKotlin) {
  let out = source;
  const missing = REQUIRED_IMPORTS.filter((imp) => {
    const re = new RegExp(`^\\s*import\\s+${escapeRegExp(imp)}\\s*;?\\s*$`, 'm');
    return !re.test(out);
  });
  if (missing.length === 0) return out;

  const importBlock = missing
    .map((imp) => (isKotlin ? `import ${imp}` : `import ${imp};`))
    .join('\n');

  const lastImportMatch = [...out.matchAll(/^\s*import\s+[^\r\n]+$/gm)].at(-1);
  if (lastImportMatch && lastImportMatch.index !== undefined) {
    const insertPos = lastImportMatch.index + lastImportMatch[0].length;
    return `${out.slice(0, insertPos)}\n${importBlock}${out.slice(insertPos)}`;
  }

  const pkgMatch = out.match(/^\s*package\s+[^\r\n]+$/m);
  if (pkgMatch && pkgMatch.index !== undefined) {
    const insertPos = pkgMatch.index + pkgMatch[0].length;
    return `${out.slice(0, insertPos)}\n\n${importBlock}${out.slice(insertPos)}`;
  }

  return `${importBlock}\n\n${out}`;
}

function injectBeforeClosingBrace(source, snippet) {
  const lastBrace = source.lastIndexOf('}');
  if (lastBrace === -1) return source;
  return `${source.slice(0, lastBrace)}\n${snippet}\n${source.slice(lastBrace)}`;
}

function patchMainActivityJava(source) {
  if (
    source.includes(MARKER) &&
    source.includes('onResume') &&
    source.includes('onWindowFocusChanged') &&
    source.includes('getDecorView().post')
  ) {
    return { content: source, changed: false };
  }

  let out = ensureImports(source, false);

  const onCreateRegex =
    /(public|protected)\s+void\s+onCreate\s*\(\s*Bundle\s+\w+\s*\)\s*\{/;
  if (onCreateRegex.test(out)) {
    if (!/onCreate\s*\([^)]*\)\s*\{[\s\S]*?enableImmersiveFullscreen\s*\(/.test(out)) {
      out = out.replace(
        onCreateRegex,
        (match) =>
          `${match}\n        enableImmersiveFullscreen();\n        getWindow().getDecorView().post(this::enableImmersiveFullscreen);`
      );
    } else if (!out.includes('getDecorView().post(this::enableImmersiveFullscreen)')) {
      out = out.replace(
        /enableImmersiveFullscreen\s*\(\s*\)\s*;/,
        'enableImmersiveFullscreen();\n        getWindow().getDecorView().post(this::enableImmersiveFullscreen);'
      );
    }
  } else {
    out = injectBeforeClosingBrace(
      out,
      `    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        enableImmersiveFullscreen();
        getWindow().getDecorView().post(this::enableImmersiveFullscreen);
    }`
    );
  }

  const onResumeRegex = /public\s+void\s+onResume\s*\(\s*\)\s*\{/;
  if (onResumeRegex.test(out)) {
    if (!/onResume\s*\(\s*\)\s*\{[\s\S]*?enableImmersiveFullscreen\s*\(/.test(out)) {
      out = out.replace(
        onResumeRegex,
        (match) =>
          `${match}\n        enableImmersiveFullscreen();\n        getWindow().getDecorView().post(this::enableImmersiveFullscreen);`
      );
    }
  } else {
    out = injectBeforeClosingBrace(
      out,
      `    @Override
    public void onResume() {
        super.onResume();
        enableImmersiveFullscreen();
        getWindow().getDecorView().post(this::enableImmersiveFullscreen);
    }`
    );
  }

  const onFocusRegex =
    /public\s+void\s+onWindowFocusChanged\s*\(\s*boolean\s+(\w+)\s*\)\s*\{/;
  if (onFocusRegex.test(out)) {
    if (!/onWindowFocusChanged\s*\([^)]*\)\s*\{[\s\S]*?enableImmersiveFullscreen\s*\(/.test(out)) {
      out = out.replace(
        onFocusRegex,
        (match, paramName) => `${match}\n        if (${paramName}) enableImmersiveFullscreen();`
      );
    }
  } else {
    out = injectBeforeClosingBrace(
      out,
      `    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveFullscreen();
        }
    }`
    );
  }

  if (!out.includes('private void enableImmersiveFullscreen()')) {
    out = injectBeforeClosingBrace(
      out,
      `    // ${MARKER}
    private void enableImmersiveFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
    }`
    );
  } else {
    out = out.replace(/GRIDLINE_IMMERSIVE_FULLSCREEN_PATCH(?:_V\d+)?/, MARKER);
  }

  return { content: out, changed: out !== source };
}

function patchMainActivityKotlin(source) {
  if (
    source.includes(MARKER) &&
    source.includes('onResume') &&
    source.includes('onWindowFocusChanged') &&
    source.includes('decorView.post')
  ) {
    return { content: source, changed: false };
  }

  let out = ensureImports(source, true);

  const onCreateRegex =
    /override\s+fun\s+onCreate\s*\(\s*savedInstanceState\s*:\s*Bundle\?\s*\)\s*\{/;
  if (onCreateRegex.test(out)) {
    if (!/onCreate\s*\([^)]*\)\s*\{[\s\S]*?enableImmersiveFullscreen\s*\(/.test(out)) {
      out = out.replace(
        onCreateRegex,
        (match) =>
          `${match}\n        enableImmersiveFullscreen()\n        window.decorView.post { enableImmersiveFullscreen() }`
      );
    } else if (!out.includes('decorView.post { enableImmersiveFullscreen() }')) {
      out = out.replace(
        /enableImmersiveFullscreen\s*\(\s*\)/,
        'enableImmersiveFullscreen()\n        window.decorView.post { enableImmersiveFullscreen() }'
      );
    }
  } else {
    out = injectBeforeClosingBrace(
      out,
      `    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableImmersiveFullscreen()
        window.decorView.post { enableImmersiveFullscreen() }
    }`
    );
  }

  const onResumeRegex = /override\s+fun\s+onResume\s*\(\s*\)\s*\{/;
  if (onResumeRegex.test(out)) {
    if (!/onResume\s*\(\s*\)\s*\{[\s\S]*?enableImmersiveFullscreen\s*\(/.test(out)) {
      out = out.replace(
        onResumeRegex,
        (match) =>
          `${match}\n        enableImmersiveFullscreen()\n        window.decorView.post { enableImmersiveFullscreen() }`
      );
    }
  } else {
    out = injectBeforeClosingBrace(
      out,
      `    override fun onResume() {
        super.onResume()
        enableImmersiveFullscreen()
        window.decorView.post { enableImmersiveFullscreen() }
    }`
    );
  }

  const onFocusRegex = /override\s+fun\s+onWindowFocusChanged\s*\(\s*(\w+)\s*:\s*Boolean\s*\)\s*\{/;
  if (onFocusRegex.test(out)) {
    if (!/onWindowFocusChanged\s*\([^)]*\)\s*\{[\s\S]*?enableImmersiveFullscreen\s*\(/.test(out)) {
      out = out.replace(
        onFocusRegex,
        (match, paramName) => `${match}\n        if (${paramName}) enableImmersiveFullscreen()`
      );
    }
  } else {
    out = injectBeforeClosingBrace(
      out,
      `    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            enableImmersiveFullscreen()
        }
    }`
    );
  }

  if (!out.includes('private fun enableImmersiveFullscreen()')) {
    out = injectBeforeClosingBrace(
      out,
      `    // ${MARKER}
    private fun enableImmersiveFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val lp = window.attributes
            lp.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            window.attributes = lp
        }
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.systemBars())
    }`
    );
  } else {
    out = out.replace(/GRIDLINE_IMMERSIVE_FULLSCREEN_PATCH(?:_V\d+)?/, MARKER);
  }

  return { content: out, changed: out !== source };
}

function appendAttrToOpeningTag(tag, attrLine) {
  if (/\s*\/>$/.test(tag)) {
    return tag.replace(/\s*\/>$/, `\n            ${attrLine} />`);
  }
  return tag.replace(/>$/, `\n            ${attrLine}>`);
}

function patchAndroidManifest(source) {
  const activityRegex = /<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*>/;
  const match = source.match(activityRegex);
  if (!match) return { content: source, changed: false };

  let tag = match[0];

  if (/android:screenOrientation="[^"]*"/.test(tag)) {
    tag = tag.replace(
      /android:screenOrientation="[^"]*"/,
      'android:screenOrientation="sensorLandscape"'
    );
  } else {
    tag = appendAttrToOpeningTag(tag, 'android:screenOrientation="sensorLandscape"');
  }

  const configMatch = tag.match(/android:configChanges="([^"]*)"/);
  if (configMatch) {
    const existing = configMatch[1]
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const item of REQUIRED_CONFIG_CHANGES) {
      if (!existing.includes(item)) {
        existing.push(item);
      }
    }
    tag = tag.replace(
      /android:configChanges="[^"]*"/,
      `android:configChanges="${existing.join('|')}"`
    );
  } else {
    tag = appendAttrToOpeningTag(
      tag,
      `android:configChanges="${REQUIRED_CONFIG_CHANGES.join('|')}"`
    );
  }

  const out = source.replace(activityRegex, tag);
  return { content: out, changed: out !== source };
}

function patchStylesXml(source) {
  let out = source;

  if (!/xmlns:tools="http:\/\/schemas\.android\.com\/tools"/.test(out)) {
    out = out.replace(
      /<resources\b/,
      '<resources xmlns:tools="http://schemas.android.com/tools"'
    );
  }

  const targetStyleNames = ['AppTheme.NoActionBarLaunch', 'AppTheme.NoActionBar'];
  let matchedAny = false;

  for (const styleName of targetStyleNames) {
    const re = new RegExp(
      `(<style\\b[^>]*name="${escapeRegExp(styleName)}"[^>]*>)([\\s\\S]*?)(</style>)`
    );
    if (!re.test(out)) continue;
    matchedAny = true;
    out = out.replace(re, (_, open, body, close) => {
      let nextBody = body;
      for (const item of REQUIRED_STYLE_ITEMS) {
        const itemRe = new RegExp(
          `<item\\b[^>]*name="${escapeRegExp(item.name)}"[^>]*>[\\s\\S]*?</item>`
        );
        if (itemRe.test(nextBody)) {
          nextBody = nextBody.replace(itemRe, item.xml);
        } else {
          nextBody = `${nextBody.trimEnd()}\n        ${item.xml}\n    `;
        }
      }
      return `${open}${nextBody}${close}`;
    });
  }

  if (!matchedAny) {
    const fallbackRe = /(<style\b[^>]*name="AppTheme"[^>]*>)([\s\S]*?)(<\/style>)/;
    if (fallbackRe.test(out)) {
      out = out.replace(fallbackRe, (_, open, body, close) => {
        let nextBody = body;
        for (const item of REQUIRED_STYLE_ITEMS) {
          const itemRe = new RegExp(
            `<item\\b[^>]*name="${escapeRegExp(item.name)}"[^>]*>[\\s\\S]*?</item>`
          );
          if (itemRe.test(nextBody)) {
            nextBody = nextBody.replace(itemRe, item.xml);
          } else {
            nextBody = `${nextBody.trimEnd()}\n        ${item.xml}\n    `;
          }
        }
        return `${open}${nextBody}${close}`;
      });
    }
  }

  return { content: out, changed: out !== source };
}

function main() {
  const androidDir = path.resolve(process.cwd(), process.argv[2] || 'android');
  if (!fs.existsSync(androidDir)) {
    console.log(`[android:fullscreen] Skipped: '${androidDir}' does not exist yet.`);
    process.exit(0);
  }

  let patchedCount = 0;

  // 1. MainActivity.java / MainActivity.kt
  const mainActivity =
    findFileRecursive(path.join(androidDir, 'app/src/main/java'), [
      'MainActivity.java',
      'MainActivity.kt',
    ]) ||
    findFileRecursive(path.join(androidDir, 'app/src/main/kotlin'), [
      'MainActivity.kt',
      'MainActivity.java',
    ]);

  if (mainActivity) {
    const raw = fs.readFileSync(mainActivity, 'utf8');
    const isKotlin = mainActivity.endsWith('.kt');
    const result = isKotlin ? patchMainActivityKotlin(raw) : patchMainActivityJava(raw);
    if (result.changed) {
      fs.writeFileSync(mainActivity, result.content, 'utf8');
      patchedCount += 1;
      console.log(`[android:fullscreen] Patched ${path.relative(process.cwd(), mainActivity)}`);
    } else {
      console.log(`[android:fullscreen] Already patched: ${path.relative(process.cwd(), mainActivity)}`);
    }
  } else {
    console.log('[android:fullscreen] Warning: MainActivity not found.');
  }

  // 2. AndroidManifest.xml
  const manifestPath = path.join(androidDir, 'app/src/main/AndroidManifest.xml');
  if (fs.existsSync(manifestPath)) {
    const raw = fs.readFileSync(manifestPath, 'utf8');
    const result = patchAndroidManifest(raw);
    if (result.changed) {
      fs.writeFileSync(manifestPath, result.content, 'utf8');
      patchedCount += 1;
      console.log(`[android:fullscreen] Patched ${path.relative(process.cwd(), manifestPath)}`);
    } else {
      console.log(`[android:fullscreen] Already patched: ${path.relative(process.cwd(), manifestPath)}`);
    }
  } else {
    console.log('[android:fullscreen] Warning: AndroidManifest.xml not found.');
  }

  // 3. styles.xml
  const stylesPath = path.join(androidDir, 'app/src/main/res/values/styles.xml');
  if (fs.existsSync(stylesPath)) {
    const raw = fs.readFileSync(stylesPath, 'utf8');
    const result = patchStylesXml(raw);
    if (result.changed) {
      fs.writeFileSync(stylesPath, result.content, 'utf8');
      patchedCount += 1;
      console.log(`[android:fullscreen] Patched ${path.relative(process.cwd(), stylesPath)}`);
    } else {
      console.log(`[android:fullscreen] Already patched: ${path.relative(process.cwd(), stylesPath)}`);
    }
  } else {
    console.log('[android:fullscreen] Warning: styles.xml not found.');
  }

  console.log(`[android:fullscreen] Done (${patchedCount} file(s) updated).`);
}

main();
