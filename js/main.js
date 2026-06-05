window.addEventListener('DOMContentLoaded', () => {
  // Load saved collections or create default global
  handleLoad();
});

// =====================
// APP STATE
// -> All changes go through appState
// -> All rendering come from appState
// =====================
const appState = {
  collections: new Map(),
  SAVE_KEY: '123_SAVE_KEY',
  ApiUrl: `https://picsum.photos/v2/list?page=15&limit=5`,
  index: 0, // tracks what image is rendered in main view
  isLoading: false,
};

// =====================
// COLLECTION CLASS
// -> Handles user & global collection creation
// -> init directly to [appState.collections] - id = key
// =====================
class Collection {
  // optional `skipInit` prevents auto-fetch for 'global' when rehydrating
  constructor(id, type, isActive, container, skipInit = false) {
    this.id = id;
    this.type = type;
    this.isActive = isActive;
    this.container = container;
    this.images = [];
    this.el = this.type === 'user' ? this.createCollectionNode() : null;
    if (this.type === 'user') {
      container.appendChild(this.el);
    } else if (!skipInit) {
      fetchListOfImages();
    }
  }

  addImage(image) {
    // if (this.images.some((classImage) => classImage.id === image.id)) {
    //   return;
    // };
    const dupeCheck = this.isDuplicate(image);
    if (dupeCheck.isDupe) return dupeCheck;
    
    this.images.push({ id: image.id, author: image.author });
    this.renderImage(image);
    handleSave();
    // return {dupe: true, collection: this.id};
  }

  isDuplicate(image) {
    const isDupe = this.images.some((classImage) => classImage.id === image.id);
    return {
      isDupe: isDupe,
      collection: this.id,
    }
  }

  removeImage(id) {
    this.images = this.images.filter((image) => image.id !== id);
    handleSave();
  }

  renderImage(image) {
    if (this.type === 'user') {
      this.renderUserImage(image);
    }

    if (this.type === 'global') {
      this.renderGlobalImage(image);
    }
  }

  renderGlobalImage(image) {
    const imgElement = document.querySelector('.viewer__image');
    const imgCaption = document.querySelector('.viewer__caption');

    imgElement.src = `https://picsum.photos/id/${image.id}/500.webp`;
    imgCaption.textContent = `Image Author, ${image.author}`;
  }

  renderUserImage(image) {
    const container = document.querySelector(`[data-id="${this.id}"]`);
    const node = this.createImageNode(image);
    container.appendChild(node);
  }

  createImageNode(image) {
    const figure = document.createElement('figure');
    figure.classList.add('collection__image-item');
    figure.dataset.imageId = image.id;

    const imgEl = document.createElement('img');
    imgEl.src = `https://picsum.photos/id/${image.id}/100.webp`;
    imgEl.alt = image.author;
    imgEl.dataset.imgId = image.id;

    const caption = document.createElement('figcaption');
    caption.classList.add('collection__caption');
    caption.innerHTML = `Author,<br/> ${image.author}`;

    const deleteBtn = document.createElement('button');
    deleteBtn.classList.add('collection__delete-btn');
    deleteBtn.classList.add('material-symbols-outlined');
    deleteBtn.textContent = 'delete_forever';
    deleteBtn.dataset.imgId = image.id;

    figure.append(deleteBtn, imgEl, caption);

    return figure;
  }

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

    // Status elements
    const statusContainer = document.createElement('div');
    statusContainer.classList.add('collection__status');

    const status = document.createElement('span');
    status.classList.add(this.isActive ? 'active' : 'inactive');
    status.textContent = this.isActive ? 'Active' : 'Inactive';

    // const statusSwitchBtn = document.createElement('button');
    // statusSwitchBtn.classList.add('collection__status-switch-btn');
    // statusSwitchBtn.textContent = 'switch';

    // status switch button
    const label = document.createElement('label');
    label.classList.add('switch');

    const input = document.createElement('input');
    input.classList.add(
      'collection__status-switch-btn',
      'collection__status-toggle'
    );
    input.type = 'checkbox';
    input.checked = !!this.isActive;

    const slider = document.createElement('div');
    slider.classList.add('slider');

    const sliderBtn = document.createElement('div');
    sliderBtn.classList.add('slider-btn');

    // inner decorative elements
    const light1 = document.createElement('div');
    light1.classList.add('light');

    const texture1 = document.createElement('div');
    texture1.classList.add('texture');

    const texture2 = document.createElement('div');
    texture2.classList.add('texture');

    const texture3 = document.createElement('div');
    texture3.classList.add('texture');

    const light2 = document.createElement('div');
    light2.classList.add('light');

    // build structure
    sliderBtn.append(light1, texture1, texture2, texture3, light2);
    slider.appendChild(sliderBtn);

    label.append(input, slider);

    // const warningSpan = document.createElement('span');
    // warningSpan.classList.add('material-symbols-outlined');
    // warningSpan.classList.add('warning-icon');
    // warningSpan.textContent = 'exclamation';

    const deleteCollectionBtn = document.createElement('button');
    deleteCollectionBtn.classList.add('collection__delete-collection-btn');
    // deleteCollectionBtn.classList.add('riser-btn');
    deleteCollectionBtn.textContent = 'delete collection';

    statusContainer.appendChild(status);
    statusContainer.appendChild(label); // switch button
    header.appendChild(statusContainer);
    header.appendChild(deleteCollectionBtn);
    article.appendChild(header);

    const imagesGrid = document.createElement('div');
    imagesGrid.classList.add('collection__images');
    imagesGrid.dataset.id = this.id;
    article.appendChild(imagesGrid);

    return article;
  }
}

// =====================
// CREATE USER COLLECTION
// TODO Failed collection creation error (invalid email || duplicate collection)
// =====================
const formSubmit = document.querySelector('.form--collection');

formSubmit.addEventListener('submit', (e) => {
  e.preventDefault();
  const emailRegex =
    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@(([[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}))$/;

  const userEmail = document.getElementById('email').value.trim().toLowerCase();
  const isValid = emailRegex.test(userEmail) || false; // trigger error from here

  if (!isValid || appState.collections.has(userEmail)) {
    console.error('collection not created');
    document.getElementById('email').focus();
    return;
  }

  const userCollectionContainer = document.querySelector('.collections__list');
  appState.collections.set(
    userEmail,
    new Collection(userEmail, 'user', true, userCollectionContainer)
  );
  handleSave();
  // console.log('Created Collection', appState.collections.get(userEmail));
  document.getElementById('email').value = '';
});

// =====================
// API FETCH FUNCTION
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

    const globalCol = appState.collections.get('global');
    if (!globalCol) {
      console.error('Global collection missing');
      return;
    }

    // filter out any images we already have (by id) to avoid duplicates
    const existingIds = new Set(globalCol.images.map((img) => String(img.id)));
    const uniqueNew =
      Array.isArray(newImages) ?
        newImages.filter((img) => !existingIds.has(String(img.id)))
      : [];

    if (uniqueNew.length === 0) {
      console.info('No unique images found on fetched page');
      // Persist updated ApiUrl so reloads won't re-request the same page
      handleSave();
      return;
    }

    // Logic to render next first image after fetch + update appState.index
    const imageIndex =
      globalCol.images.length === 0 ? 0 : globalCol.images.length;
    appState.index = imageIndex;
    globalCol.images.push(...uniqueNew);
    globalCol.renderImage(globalCol.images[imageIndex]);
    handleSave();
  } catch (error) {
    console.error(error);
  }
}

// =====================
// API HEADER PARSER
// -> Use to get next page URL from header -> Persistant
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
// MAIN IMG VIEWER INTERACTION HANDLER
// TODO Disable buttons where required
// =====================
const nextBtn = document.querySelector('.next-btn');

nextBtn.addEventListener('click', () => {
  const globalArray = appState.collections.get('global').images;
  let nextImage = globalArray[parseInt(appState.index) + 1];
  if (nextImage === undefined) {
    console.error('no next image');
    console.info('loading more images');
    fetchListOfImages();
    return;
  }
  appState.collections.get('global').renderImage(nextImage, 'global');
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
  appState.collections.get('global').renderImage(previousImage, 'global');
  appState.index--;
});

// =====================
// ASSIGN IMAGE TO COLLECTION
// TODO Display warning of no collection created
// =====================
const assignBtn = document.querySelector('.assign-btn');

assignBtn.addEventListener('click', () => {
  currentImage = appState.collections.get('global').images[appState.index];
  // console.log('current Image in main viewer: ', currentImage);

  // check for missing collection -> warn and focus collection creation input
  if (appState.collections.size === 1) {
    const noColWarning = document.querySelector('.collection-warning--absent');
    const inputEl = document.getElementById('email');
    noColWarning.textContent = 'No Collection Created!';

    noColWarning.style.visibility = 'visible';
    inputEl.focus();

    setTimeout(() => {
      console.log('timeout started');
      noColWarning.style.visibility = 'hidden';
    }, 3000);
    return;
  }


  // Check for active collection -> display warning
  let isAnyActive = false;

  for (const obj of appState.collections.values()) {
    if (obj.isActive && obj.type === 'user') {
      isAnyActive = true;
      break;
    }
  }

  if (!isAnyActive) {
    const noColWarning = document.querySelector('.collection-warning--absent');
    const inputEl = document.getElementById('email');
    noColWarning.textContent = 'No Active Collection';

    noColWarning.style.visibility = 'visible';

    setTimeout(() => {
      console.log('timeout started');
      noColWarning.style.visibility = 'hidden';
      // This feels awful :D
      document.querySelector('[data-collection-id]').scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 3000);
    
    return;
  }

  appState.collections.forEach((collection) => {
    if (collection.type === 'user' && collection.isActive) {
      const result = collection.addImage(currentImage);
      if (!result) return;
      if (result.isDupe) {
        const noColWarning = document.querySelector('.collection-warning--duplicate');
        noColWarning.textContent = `Duplicate Assignment on ${result.collection} prevented`;
        noColWarning.style.visibility = 'visible';
        setTimeout(() => {
          console.log('timeout started');
          noColWarning.style.visibility = 'hidden';
        }, 3000);
      }
      // console.log(`Assigned image ${currentImage.id} to ${collection.id}`);
    }
  });
});

// =====================
// COLLECTION INTERACTION HANDLER
// DELETE IMAGE || DELETE COLLECTION || SET ACTIVE STATE
// =====================
const collectionContainer = document.querySelector('.collections__list');

collectionContainer.addEventListener('click', (e) => {
  // If user clicks the visual switch (label/slider) capture it and route to the checkbox
  const switchLabel = e.target.closest('.switch');
  if (switchLabel) {
    const checkbox = switchLabel.querySelector(
      'input[type="checkbox"].collection__status-toggle, input[type="checkbox"].collection__status-switch-btn'
    );
    if (checkbox) {
      handleToggleCollectionStatus(checkbox);
      return;
    }
  }

  const statusToggle = e.target.closest('.collection__status-toggle');
  if (statusToggle) {
    handleToggleCollectionStatus(statusToggle);
    return;
  }
  const statusSwitchBtn = e.target.closest('.collection__status-switch-btn');
  if (statusSwitchBtn) {
    handleToggleCollectionStatus(statusSwitchBtn);
    return;
  }
  const deleteCollectionBtn = e.target.closest(
    '.collection__delete-collection-btn'
  );
  if (deleteCollectionBtn) {
    handleDeleteCollection(deleteCollectionBtn);
    return;
  }

  const deleteImageBtn = e.target.closest('.collection__delete-btn');
  if (deleteImageBtn) {
    handleDeleteImage(deleteImageBtn);
  }
});

function handleDeleteCollection(deleteBtn) {
  const collectionEl = deleteBtn.closest('[data-collection-id]');
  const collectionId = collectionEl.dataset.collectionId;
  deleteUserCollection(collectionId);
  collectionEl.remove();
}

function deleteUserCollection(collectionId) {
  if (!appState.collections.has(collectionId)) return;
  appState.collections.delete(collectionId);
  handleSave();
}

function handleDeleteImage(deleteBtn) {
  const figure = deleteBtn.closest('[data-image-id]');
  const imageId = figure.dataset.imageId;
  const collectionEl = deleteBtn.closest('[data-collection-id]');
  const collectionId = collectionEl.dataset.collectionId;

  appState.collections.get(collectionId).removeImage(imageId);
  figure.remove();
}

function handleToggleCollectionStatus(switchBtn) {
  const collectionEl = switchBtn.closest('[data-collection-id]');
  if (!collectionEl) return;
  const collectionId = collectionEl.dataset.collectionId;
  const collection = appState.collections.get(collectionId);
  if (!collection) return;
  // If the trigger is a checkbox, set state from its checked value; otherwise toggle
  if (switchBtn.matches && switchBtn.matches('input[type="checkbox"]')) {
    collection.isActive = switchBtn.checked;
  } else {
    collection.isActive = !collection.isActive;
    // sync any checkbox in the UI
    const checkbox = collectionEl.querySelector('.collection__status-toggle');
    if (checkbox) checkbox.checked = collection.isActive;
  }

  const statusSpan = collectionEl.querySelector('.collection__status span');
  if (statusSpan) {
    statusSpan.textContent = collection.isActive ? 'Active' : 'Inactive';
    statusSpan.classList.toggle('active', collection.isActive);
    statusSpan.classList.toggle('inactive', !collection.isActive);
  }

  handleSave();
}

// =====================
// PERSISTENCE: SAVE / LOAD
// - Saves all collections into one object under localStorage[appState.SAVE_KEY]
// - Rehydrates collections on page load and re-initializes them
// =====================
function handleSave() {
  if (appState.isLoading) return;
  const out = {};
  appState.collections.forEach((collection, key) => {
    const colObj = {
      id: collection.id,
      type: collection.type,
      isActive: collection.isActive,
      images: Array.isArray(collection.images) ? collection.images.slice() : [],
    };
    // persist the global fetch pointer so reloads continue from the correct page
    if (key === 'global') {
      colObj.apiUrl = appState.ApiUrl;
    }
    out[key] = colObj;
  });
  try {
    localStorage.setItem(appState.SAVE_KEY, JSON.stringify(out));
  } catch (err) {
    console.error('Failed to save app state:', err);
  }
}

function handleLoad() {
  appState.isLoading = true;
  const mainViewer = document.querySelector('.viewer__container');
  const userCollectionContainer = document.querySelector('.collections__list');
  const raw = localStorage.getItem(appState.SAVE_KEY);
  if (!raw) {
    // no saved data -> create default global collection (standard init)
    appState.collections.set(
      'global',
      new Collection('global', 'global', true, mainViewer)
    );
    appState.isLoading = false;
    return;
  }

  try {
    const parsed = JSON.parse(raw);

    for (const key in parsed) {
      const col = parsed[key];
      if (col.type === 'user') {
        const collection = new Collection(
          col.id,
          'user',
          col.isActive,
          userCollectionContainer
        );
        // re-add images via existing API (will be no-op for duplicates)
        if (Array.isArray(col.images)) {
          col.images.forEach((img) => collection.addImage(img));
        }
        appState.collections.set(col.id, collection);
      } else if (col.type === 'global') {
        // create global without triggering fetch (we'll re-render saved images)
        const collection = new Collection(
          col.id,
          'global',
          col.isActive,
          mainViewer,
          true
        );
        collection.images = Array.isArray(col.images) ? col.images.slice() : [];
        // restore ApiUrl (next page) so subsequent fetches continue where we left off
        if (col.apiUrl) appState.ApiUrl = col.apiUrl;
        appState.collections.set(col.id, collection);
        if (collection.images.length > 0) {
          // show the last saved image on load (last index = length - 1)
          const lastIndex = Math.max(0, collection.images.length - 1);
          appState.index = lastIndex;
          collection.renderImage(collection.images[appState.index]);
        } else {
          // no saved global images, fetch fresh
          fetchListOfImages();
        }
      } else {
        // fallback - recreate as user-type
        const collection = new Collection(
          col.id,
          col.type,
          col.isActive,
          userCollectionContainer
        );
        if (Array.isArray(col.images))
          col.images.forEach((img) => collection.addImage(img));
        appState.collections.set(col.id, collection);
      }
    }

    // ensure a global collection exists
    if (!appState.collections.has('global')) {
      appState.collections.set(
        'global',
        new Collection('global', 'global', true, mainViewer)
      );
    }
  } catch (err) {
    console.error(
      'Failed to parse saved collections, initializing default.',
      err
    );
    appState.collections.set(
      'global',
      new Collection('global', 'global', true, mainViewer)
    );
  } finally {
    appState.isLoading = false;
  }
}

// =====================
// CONSOLE TEST HELPERS
// =====================
function clearLocalStorage() {
  localStorage.clear();
}
function parseLocalStorage() {
  console.log(JSON.parse(localStorage.getItem(appState.SAVE_KEY)));
}
function getAppState() {
  console.log(appState.collections);
  console.log(`index: ${appState.index}`);
  console.log(`API URL: ${appState.ApiUrl}`);
  appState.collections.forEach((col) => {
    console.log(col);
  });
}
