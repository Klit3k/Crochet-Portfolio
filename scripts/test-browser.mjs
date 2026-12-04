import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

export async function bundleHash() {
  const bytes = await readFile(new URL('../public/app.js', import.meta.url));
  return createHash('sha256').update(bytes).digest('hex');
}

export function launchBrowser() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(path|systemroot|windir|temp|tmp|userprofile|localappdata|appdata|homedrive|homepath|comspec|programfiles(?:\(x86\))?)$/i.test(key)));
  return chromium.launch({env, args: ['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});
}
