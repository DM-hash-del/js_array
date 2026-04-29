window.addEventListener('DOMContentLoaded', () => {
  const mainViewer = document.querySelector('.viewer__container');
  appState.collections.set(
    'global',
    new Collection('global', 'global', true, mainViewer)
  );
  // fetchListOfImages();
});

// =====================
// APP STATE
// -> All changes go through state
// -> All rendering come from state
// =====================
const appState = {
  collections: new Map(),
  ApiUrl: `https://picsum.photos/v2/list?page=10&limit=5`,
  index: 0, // tracks what image is rendered in main view
};

// =====================
// COLLECTION CLASS
// -> Handles user & global collection creation
// -> init directly to [appState.collections] - id = key
// =====================
class Collection {
  constructor(id, type, isActive, container) {
    this.id = id;
    this.type = type;
    this.isActive = isActive;
    this.container = container;
    this.images = [];
    this.el = this.type === 'user' ? this.createCollectionNode() : null;
    this.type === 'user' ? container.appendChild(this.el) : fetchListOfImages();
  }

  addImage(image) {
    if (this.images.some((classImage) => classImage.id === image.id)) return;
    this.images.push({ id: image.id, author: image.author });
    this.type === 'user' ?
      this.createImage(image, 'user')
    : this.createImage(image, 'global');
  }

  removeImage(id) {
    this.images = this.images.filter((image) => image.id !== id);
  }

  // render() {
  //   this.images.forEach((img) => {
  //     this.createImage(img, this.type);
  //   })
  // }

  createCollectionNode() {
    const article = document.createElement('article');
    article.classList.add('collection');
    article.dataset.collectionId = this.id;
    const header = document.createElement('header');
    header.classList.add('collection__header');

    const h2 = document.createElement('h2');
    h2.classList.add('collection__title');
    h2.textContent = this.id;
    header.appendChild(h2);

    const statusContainer = document.createElement('div');
    statusContainer.classList.add('collection__status');
    const status = document.createElement('span');
    // ! 'active' or 'inactive' classes -> base 'active'
    status.classList.add('active');
    status.textContent = 'Active';
    statusContainer.appendChild(status);
    header.appendChild(statusContainer);

    article.appendChild(header);

    const imagesGrid = document.createElement('div');
    imagesGrid.classList.add('collection__images');
    imagesGrid.dataset.id = this.id;
    article.appendChild(imagesGrid);

    return article;
  }

  createImage(image, type) {
    // TODO split create/render
    // TODO Create delete button node
    if (type === 'user') {
      const collectionContainer = document.querySelector(
        `[data-id="${this.id}"`
      );

      const figure = document.createElement('figure');
      figure.classList.add('collection__image-item');
      figure.dataset.imageId = image.id;

      const imgEl = document.createElement('img');
      imgEl.src = `https://picsum.photos/id/${image.id}/100.webp`;
      imgEl.alt = `${image.author}`;
      imgEl.classList.add('collection__image');
      // imgEl.dataset.collectionId = this.id;
      imgEl.dataset.imgId = image.id;

      const caption = document.createElement('figcaption');
      caption.classList.add('collection__caption');
      caption.textContent = `Author, ${image.author}`;

      const deleteBtn = document.createElement('button');
      deleteBtn.classList.add('collection__delete-btn');
      deleteBtn.textContent = 'delete';
      deleteBtn.dataset.imgId = image.id;

      figure.appendChild(deleteBtn);
      figure.appendChild(imgEl);
      figure.appendChild(caption);

      collectionContainer.appendChild(figure);
    }
    // TODO split create/render
    if (type === 'global') {
      const imgElement = document.querySelector('.viewer__image');
      const imgCaption = document.querySelector('.viewer__caption');
      imgElement.src = `https://picsum.photos/id/${image.id}/500.webp`;
      imgCaption.textContent = `Image Author, ${image.author}`;
    }
  }
}

// =====================
// CREATE USER COLLECTION
// TODO Prevent duplicates
// =====================
const formSubmit = document.querySelector('.form--collection');

formSubmit.addEventListener('submit', (e) => {
  e.preventDefault();
  // TODO email validation logic
  const userEmail = document.getElementById('email').value.trim();
  if (appState.collections.has(userEmail)) {
    console.error("Email already exists - collection not created");
    return;
  }

  const userCollectionContainer = document.querySelector('.collections__list');
  appState.collections.set(
    userEmail,
    new Collection(userEmail, 'user', true, userCollectionContainer)
  );
  console.log('Created Collection', appState.collections.get(userEmail));
});

// =====================
// API FETCH FUNCTION
// TODO Revise which image gets rendered to main viewer logic
// =====================
async function fetchListOfImages() {
  if (!appState.ApiUrl) {
    console.error('no more pages');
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

    // Logic to render next first image after fetch + update appState.index
    const imageIndex =
      appState.collections.get('global').images.length === 0 ?
        0
      : appState.collections.get('global').images.length;
    appState.index = imageIndex;
    appState.collections.get('global').images.push(...newImages);
    appState.collections
      .get('global')
      .createImage(
        appState.collections.get('global').images[imageIndex],
        'global'
      );
  } catch (error) {
    console.error(error);
  }
}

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
// DOM MAIN IMG VIEWER NAVIGATION
// TODO Disable buttons where required
// TODO conditional logic for "no next image" perform fetch request.
// =====================
const nextBtn = document.querySelector('.next-btn');

nextBtn.addEventListener('click', () => {
  const globalArray = appState.collections.get('global').images;
  let nextImage = globalArray[parseInt(appState.index) + 1];
  if (nextImage === undefined) {
    console.error('no next image');
    return;
  }
  appState.collections.get('global').createImage(nextImage, 'global');
  appState.index++;
});

const previousBtn = document.querySelector('.previous-btn');

previousBtn.addEventListener('click', () => {
  const globalArray = appState.collections.get('global').images;
  let previousImage = globalArray[parseInt(appState.index) - 1];
  if (previousImage === undefined) {
    console.error('no previous image');
    return;
  }
  appState.collections.get('global').createImage(previousImage, 'global');
  appState.index--;
});

// =====================
// ASSIGN IMAGE TO COLLECTION
// TODO Display warning of no collection created
// =====================
const assignBtn = document.querySelector('.assign-btn');

assignBtn.addEventListener('click', () => {
  currentImage = appState.collections.get('global').images[appState.index];
  console.log('current Image in main viewer: ', currentImage);

  appState.collections.forEach((collection) => {
    if (collection.type === 'user' && collection.isActive) {
      collection.addImage(currentImage);
      console.log(`Assigned image ${currentImage.id} to ${collection.id}`);
    }
  });
});

// =====================
// DELETE IMAGE FROM COLLECTION
// =====================
const collectionContainer = document.querySelector('.collections__list');

collectionContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('.collection__delete-btn');
  console.log("btn: ", btn)
  if (!btn) return;;

  const figure = btn.closest('[data-image-id]');
  console.log("figure:", figure)
  const imgId = figure.dataset.imageId;
  console.log("imgid:" ,imgId)

  const collection = btn.closest('[data-collection-id]');
  console.log("collection: ", collection)
  const collectionId = collection.dataset.collectionId;
  console.log("collectionID: ",collectionId)

  appState.collections.get(collectionId).removeImage(imgId);
  figure.remove();
});


// =====================
// DOM IMAGE ELEMENT CREATION
// ! not using this yet
// =====================
function createImgElement(image, DOMElement) {
  const fragment = document.createDocumentFragment();

  const figure = document.createElement('figure');
  figure.classList.add('viewer__image-wrapper');

  const caption = document.createElement('figcaption');
  caption.classList.add('viewer__caption');
  caption.textContent = `Image Author, ${image.author}`;

  const img = document.createElement('img');
  img.classList.add('viewer__image');
  img.src = `https://picsum.photos/id/${image.id}/500.webp`;
  img.alt = `${image.author}`;
  const srcsetArray = [400, 800, 1200, 1600].map((w) => {
    const h = Math.round((w / 16) * 9);
    return `https://picsum.photos/id/${image.id}/${w}/${h}.webp ${w}w`;
  });
  img.srcset = srcsetArray.join(', ');
  img.sizes = `(min-width: 1200px) 1600px, (min-width: 800px) 1200px, (min-width: 400px) 800px, 100vw`;
  img.width = 500;
  img.height = 500;

  figure.appendChild(img);
  figure.appendChild(caption);
  fragment.appendChild(figure);
  // Should maybe append the navigation buttons as well
  DOMElement.appendChild(fragment);
}
