window.addEventListener("DOMContentLoaded", () => {
  appState.collections.set('global', new Collection('global', 'global', true));
  console.log(appState.collections.get('global'));
})


// =====================
// APP STATE
// -> All changes go through state
// -> All rendering come from state
// =====================
const appState = {
  collections: new Map(),
  ApiUrl: `https://picsum.photos/v2/list?page=1&limit=5`,
};


// =====================
// COLLECTION CLASS
// -> Handles user & global collection creation
// -> init directly to [appState.collections]
// - id = key
// =====================
class Collection {
  constructor(id, type, isActive) {
    this.id = id;
    this.type = type;
    this.isActive = isActive;
    this.images = [];
  }

  addImage(image) {
    if (this.images.some((classImage) => classImage.id === image.id)) return;
    this.images.push({id: image.id, author: image.author});
  }

  removeImage(id) {
    this.images = this.images.filter((image) => image.id !== id);
  }
};


// =====================
// API HEADER PARSER
// -> Used to get next page URL from header
// =====================
function parseLinkHeader(header) {
  if (!header) return {};

  const links = {};
  const parts = header.split(/,\s*/);

  for (const part of parts) {
    const match = part
      .trim()
      .match(/<([^>]+)>\s*;\s*rel\s*=\s*["']?([^"'\s]+)["']?/i);
    if (match) {
      const url = match[1];
      const rel = match[2].toLowerCase();
      links[rel] = url;
    }
  }
  return links;
}

// =====================
// API FETCH FUNCTION
// =====================
async function fetchListOfImages() {
  if (!appState.ApiUrl) {
    console.log('no more pages');
    return;
  }

  try {
    const result = await fetch(appState.ApiUrl);

    if (!result.ok) {
      throw new Error(`HTTP Error: status: ${result.status}`);
    }

    const newImages = await result.json();
    
    // select next page || null -> fetchImageList catches null, returns
    const linkHeader = result.headers.get('link');
    const links = parseLinkHeader(linkHeader);
    appState.ApiUrl = links.next || null;

    console.log(newImages);
    return newImages;

  } catch (error) {
    console.error(error);
  }
}

