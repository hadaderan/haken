// Loads this site's own files: content/ (private, its own git repository) or, when it is absent,
// the public sample content.example/. A content/ that exists but fails to load is reported, not hidden.

const fromHere = (rel) => new URL(rel, import.meta.url).href;

async function exists(url) {
  try {
    return (await fetch(url, { method: "HEAD", cache: "no-store" })).ok;
  } catch {
    return false;
  }
}

// { value, error }: value is the module's default export, or null when the file is missing or broken
export async function loadSiteFile(name) {
  const own = fromHere(`../content/${name}`);
  try {
    return { value: (await import(own)).default, error: null };
  } catch (err) {
    if (await exists(own)) {
      console.error(`content/${name} could not be loaded`, err);
      return { value: null, error: `content/${name}: ${err && err.message}` };
    }
  }
  try {
    return { value: (await import(fromHere(`../content.example/${name}`))).default, error: null };
  } catch (err) {
    return { value: null, error: `content.example/${name}: ${err && err.message}` };
  }
}
