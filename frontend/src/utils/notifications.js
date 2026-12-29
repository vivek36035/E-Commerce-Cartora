const NOTIF_EVENT = 'cartora-notifs-updated';

const readList = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeList = (key, list) => {
  try {
    // Cap list to last 250 entries so localStorage stays tiny
    localStorage.setItem(key, JSON.stringify(Array.from(new Set(list)).slice(-250)));
    window.dispatchEvent(new Event(NOTIF_EVENT));
  } catch {
    // ignore storage errors
  }
};

export const getAnnNotifKey = (a) => `ann-${a._id}`;
export const getOrderNotifKey = (o) =>
  `ord-${o._id}-${o.status || 'Pending'}-ret-${o.returnRequest?.status || 'None'}`;

export const getNotifState = (userId) => {
  const uid = userId || 'guest';
  return {
    seen: new Set(readList(`cartora_notif_seen_${uid}`)),
    cleared: new Set(readList(`cartora_notif_cleared_${uid}`)),
  };
};

export const markNotifsSeen = (userId, keys) => {
  if (!keys || keys.length === 0) return;
  const uid = userId || 'guest';
  const current = readList(`cartora_notif_seen_${uid}`);
  writeList(`cartora_notif_seen_${uid}`, [...current, ...keys]);
};

export const clearAllNotifs = (userId, keys) => {
  if (!keys || keys.length === 0) return;
  const uid = userId || 'guest';
  const seen = readList(`cartora_notif_seen_${uid}`);
  const cleared = readList(`cartora_notif_cleared_${uid}`);
  writeList(`cartora_notif_seen_${uid}`, [...seen, ...keys]);
  writeList(`cartora_notif_cleared_${uid}`, [...cleared, ...keys]);
};

export const subscribeNotifs = (callback) => {
  window.addEventListener(NOTIF_EVENT, callback);
  return () => window.removeEventListener(NOTIF_EVENT, callback);
};
