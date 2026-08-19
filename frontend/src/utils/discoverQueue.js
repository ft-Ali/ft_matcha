const QUEUE_KEY = 'discover_profile_queue';
const META_KEY = 'discover_queue_meta';

export function persistDiscoverContext(queue, meta) {
  if (Array.isArray(queue) && queue.length > 0) {
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  }
  if (meta) {
    sessionStorage.setItem(META_KEY, JSON.stringify(meta));
  }
}

export function readDiscoverContext() {
  try {
    const queueRaw = sessionStorage.getItem(QUEUE_KEY);
    const metaRaw = sessionStorage.getItem(META_KEY);
    const queue = queueRaw ? JSON.parse(queueRaw) : [];
    const meta = metaRaw ? JSON.parse(metaRaw) : null;
    return {
      queue: Array.isArray(queue) ? queue : [],
      meta: meta && typeof meta === 'object' ? meta : null,
    };
  } catch {
    return { queue: [], meta: null };
  }
}

export function persistDiscoverQueue(queue) {
  persistDiscoverContext(queue, readDiscoverContext().meta);
}

export function readDiscoverQueue() {
  return readDiscoverContext().queue;
}
