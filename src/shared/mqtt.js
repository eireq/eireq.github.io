// A tiny MQTT 3.1.1 client over WebSocket, just enough for eirchess rooms and
// the Otrio hotseat link. two browsers talk through a public broker, so there is
// no server of mine in the middle. one shared link per page keeps the lobby and
// the room on the same broker: if they landed on different ones they would never
// see each other. it is a shared module because more than one game uses it now.

const BROKERS = [
  "wss://broker.hivemq.com:8884/mqtt",
  "wss://broker.emqx.io:8084/mqtt",
];

const PING_MS = 20000;
const CONNECT_TIMEOUT_MS = 10000;
const MAX_BACKOFF_MS = 8000;

// the whole page sticks to one broker; a failover moves both the lobby and the
// room together because they share this link
let brokerIndex = 0;
let instance = null;

export function randomId(length = 20) {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, length);
}

export function sharedLink() {
  if (!instance) instance = createLink();
  return instance;
}

// a subscription pattern may use "+" for one topic level, which is all the
// lobby needs to watch every open challenge at once
export function topicMatches(pattern, topic) {
  if (pattern === topic) return true;
  const patternParts = pattern.split("/");
  const topicParts = topic.split("/");
  if (patternParts.length !== topicParts.length) return false;
  return patternParts.every((part, index) => part === "+" || part === topicParts[index]);
}

function createLink() {
  const handlers = new Map();
  const statusHandlers = new Set();
  let socket = null;
  let up = false;
  let closed = false;
  let attempt = 0;
  let retry = 0;
  let generation = 0;
  let ping = 0;
  let reconnect = 0;
  let watchdog = 0;
  let buffer = new Uint8Array(0);

  const send = (bytes) => {
    if (socket && socket.readyState === WebSocket.OPEN) socket.send(bytes);
  };

  const setStatus = (value) => {
    if (up === value) return;
    up = value;
    for (const handler of statusHandlers) handler(value);
  };

  const drop = () => {
    window.clearInterval(ping);
    window.clearTimeout(watchdog);
    socket = null;
    if (closed) return;
    const wait = Math.min(MAX_BACKOFF_MS, 700 * 2 ** Math.min(retry, 4));
    brokerIndex += 1;
    retry += 1;
    setStatus(false);
    window.clearTimeout(reconnect);
    reconnect = window.setTimeout(open, wait);
  };

  const drain = () => {
    for (;;) {
      const packet = readPacket();
      if (!packet) return;
      const type = packet[0] >> 4;
      // 2 is CONNACK and 9 is SUBACK. the broker answers a CONNECT with a
      // CONNACK, and that is the moment the link is genuinely usable.
      if (type === 2) {
        window.clearTimeout(watchdog);
        retry = 0;
        setStatus(true);
        for (const topic of handlers.keys()) send(subscribePacket(topic));
        window.clearInterval(ping);
        ping = window.setInterval(() => send(pingPacket()), PING_MS);
      } else if (type === 9) {
        // SUBACK, nothing to do
      } else if (type === 3) {
        const message = readPublish(packet);
        if (!message) continue;
        for (const [pattern, set] of handlers) {
          if (!topicMatches(pattern, message.topic)) continue;
          for (const handler of set) handler(message.topic, message.text);
        }
      }
    }
  };

  const readPacket = () => {
    if (buffer.length < 2) return null;
    let multiplier = 1;
    let length = 0;
    let offset = 1;
    for (let i = 0; i < 4; i += 1) {
      if (offset >= buffer.length) return null;
      const byte = buffer[offset];
      offset += 1;
      length += (byte & 127) * multiplier;
      multiplier *= 128;
      if ((byte & 128) === 0) break;
      if (i === 3) return null;
    }
    if (buffer.length < offset + length) return null;
    const packet = buffer.slice(0, offset + length);
    buffer = buffer.slice(offset + length);
    return packet;
  };

  function open() {
    if (closed) return;
    const mine = ++generation;
    const broker = BROKERS[brokerIndex % BROKERS.length];
    attempt += 1;
    buffer = new Uint8Array(0);
    try {
      socket = new WebSocket(broker, ["mqtt"]);
    } catch {
      drop();
      return;
    }
    socket.binaryType = "arraybuffer";
    socket.onopen = () => {
      if (mine !== generation) return;
      send(connectPacket(`e${randomId(18)}`));
      window.clearTimeout(watchdog);
      watchdog = window.setTimeout(() => {
        if (mine !== generation || up) return;
        try {
          socket?.close();
        } catch {
          // already gone
        }
        // bump the generation first so the socket's own onclose, which fires
        // as a result of this close, is ignored
        generation += 1;
        drop();
      }, CONNECT_TIMEOUT_MS);
    };
    socket.onmessage = (event) => {
      if (mine !== generation) return;
      const chunk = new Uint8Array(event.data);
      const next = new Uint8Array(buffer.length + chunk.length);
      next.set(buffer);
      next.set(chunk, buffer.length);
      buffer = next;
      drain();
    };
    socket.onclose = () => {
      if (mine !== generation) return;
      drop();
    };
  }

  const link = {
    subscribe(topic, handler) {
      let set = handlers.get(topic);
      if (!set) {
        set = new Set();
        handlers.set(topic, set);
        if (up) send(subscribePacket(topic));
      }
      set.add(handler);
      return () => {
        const current = handlers.get(topic);
        if (!current) return;
        current.delete(handler);
        if (current.size) return;
        handlers.delete(topic);
        if (up) send(unsubscribePacket(topic));
      };
    },

    publish(topic, text, options = {}) {
      if (!up) return false;
      send(publishPacket(topic, text, Boolean(options.retain)));
      return true;
    },

    onStatus(handler) {
      statusHandlers.add(handler);
      handler(up);
      return () => statusHandlers.delete(handler);
    },

    isUp() {
      return up;
    },

    close() {
      closed = true;
      generation += 1;
      window.clearInterval(ping);
      window.clearTimeout(reconnect);
      window.clearTimeout(watchdog);
      setStatus(false);
      try {
        socket?.close();
      } catch {
        // already gone
      }
      socket = null;
      handlers.clear();
      statusHandlers.clear();
      if (instance === link) instance = null;
    },
  };

  open();
  return link;
}

export function readPublish(packet) {
  let offset = 1;
  let multiplier = 1;
  for (let i = 0; i < 4; i += 1) {
    const byte = packet[offset];
    offset += 1;
    multiplier *= 128;
    if ((byte & 128) === 0) break;
    if (i === 3) return null;
  }
  if (offset + 2 > packet.length) return null;
  const topicLength = (packet[offset] << 8) | packet[offset + 1];
  offset += 2;
  if (offset + topicLength > packet.length) return null;
  const topic = new TextDecoder().decode(packet.slice(offset, offset + topicLength));
  const payload = packet.slice(offset + topicLength);
  return { topic, text: new TextDecoder().decode(payload) };
}

export function connectPacket(clientId) {
  const id = utf8(clientId);
  // protocol name "MQTT", level 4, clean session, keepalive 30s
  return packet(0x10, [0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x1e, ...id]);
}

export function subscribePacket(topic) {
  return packet(0x82, [0x00, 0x01, ...utf8(topic), 0x00]);
}

export function unsubscribePacket(topic) {
  return packet(0xa2, [0x00, 0x01, ...utf8(topic)]);
}

export function publishPacket(topic, text, retain = false) {
  const body = [...utf8(topic), ...new TextEncoder().encode(text)];
  return packet(retain ? 0x31 : 0x30, body);
}

export function pingPacket() {
  return Uint8Array.from([0xc0, 0x00]);
}

function packet(header, body) {
  return Uint8Array.from([header, ...remaining(body.length), ...body]);
}

function utf8(text) {
  const bytes = new TextEncoder().encode(text);
  return [bytes.length >> 8, bytes.length & 0xff, ...bytes];
}

function remaining(length) {
  const out = [];
  do {
    let byte = length % 128;
    length = Math.floor(length / 128);
    if (length > 0) byte |= 0x80;
    out.push(byte);
  } while (length > 0);
  return out;
}
