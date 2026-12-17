// Task 1.12 - Favourites, saved on the device (spec section 7).
//
// A favourite stores the seed, the settings and the chords, so it reopens exactly the same
// exercise. Favourites stay in this browser on this device: no accounts, nothing on a server.
// If the browser blocks storage (some private modes do), saving quietly does nothing.

const KEY = 'rhythm-generator-guitar:favourites';
const MAX = 100;

function storage() {
  try { return window.localStorage; } catch (e) { return null; }
}

export function loadFavourites(store = storage()) {
  try {
    const list = JSON.parse(store?.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function saveAll(list, store) {
  try { store?.setItem(KEY, JSON.stringify(list.slice(0, MAX))); return true; } catch (e) { return false; }
}

// Save the current exercise. The query is the same as the page's address (settings.toQuery),
// so a favourite is simply a link kept on the device. Saving the same exercise twice keeps one.
export function addFavourite({ query, counts }, store = storage()) {
  const list = loadFavourites(store).filter(f => f.query !== query);
  list.unshift({ id: Date.now().toString(36), query, counts, savedAt: new Date().toISOString() });
  return saveAll(list, store) ? list : null;
}

export function removeFavourite(id, store = storage()) {
  const list = loadFavourites(store).filter(f => f.id !== id);
  saveAll(list, store);
  return list;
}

export function isFavourite(query, store = storage()) {
  return loadFavourites(store).some(f => f.query === query);
}
