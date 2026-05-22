const OSM_UA = 'daangn-map/1.0 (local dev; contact: local)';
const OSM_MIN_INTERVAL_MS = 1100;

let lastOsmRequestAt = 0;
let osmQueue: Promise<void> = Promise.resolve();

export async function osmFetch(url: string, init?: RequestInit): Promise<Response> {
  let releaseQueue: () => void = () => {};
  const previous = osmQueue;
  osmQueue = new Promise<void>((resolve) => {
    releaseQueue = resolve;
  });

  await previous;

  try {
    const elapsed = Date.now() - lastOsmRequestAt;
    const wait = OSM_MIN_INTERVAL_MS - elapsed;

    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }

    lastOsmRequestAt = Date.now();

    let response = await fetch(url, {
      ...init,
      headers: {
        'User-Agent': OSM_UA,
        ...init?.headers,
      },
    });

    if (response.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      lastOsmRequestAt = Date.now();
      response = await fetch(url, {
        ...init,
        headers: {
          'User-Agent': OSM_UA,
          ...init?.headers,
        },
      });
    }

    return response;
  } finally {
    releaseQueue();
  }
}
