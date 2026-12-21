import test from "node:test";
import assert from "node:assert/strict";
import {
  connectPacket,
  pingPacket,
  publishPacket,
  readPublish,
  subscribePacket,
  topicMatches,
  unsubscribePacket,
} from "../../src/eirchess/mqtt.js";

test("topic patterns match one level of wildcard", () => {
  assert.ok(topicMatches("eireq/eirchess/lobby/+", "eireq/eirchess/lobby/abcde"));
  assert.ok(!topicMatches("eireq/eirchess/lobby/+", "eireq/eirchess/lobby/abcde/extra"));
  assert.ok(!topicMatches("eireq/eirchess/lobby/+", "eireq/eirchess/lobby"));
  assert.ok(!topicMatches("eireq/eirchess/lobby/+", "eireq/eirchess/room/abcde"));
  assert.ok(topicMatches("eireq/eirchess/room/abcde", "eireq/eirchess/room/abcde"));
  assert.ok(!topicMatches("eireq/eirchess/room/abcde", "eireq/eirchess/room/zzzzz"));
});

test("a connect packet is MQTT 3.1.1 with a clean session", () => {
  const packet = connectPacket("client-1");
  assert.equal(packet[0], 0x10);
  // protocol name "MQTT"
  assert.deepEqual([...packet.slice(2, 6)], [0x00, 0x04, 0x4d, 0x51]);
  assert.deepEqual([...packet.slice(6, 10)], [0x54, 0x54, 0x04, 0x02]);
});

test("subscribe and unsubscribe use packet id 1", () => {
  const sub = subscribePacket("a/b");
  assert.equal(sub[0], 0x82);
  assert.deepEqual([...sub.slice(2, 4)], [0x00, 0x01]);

  const unsub = unsubscribePacket("a/b");
  assert.equal(unsub[0], 0xa2);
  assert.deepEqual([...unsub.slice(2, 4)], [0x00, 0x01]);
});

test("a ping is the two-byte keepalive", () => {
  assert.deepEqual([...pingPacket()], [0xc0, 0x00]);
});

test("a published payload round-trips through the reader", () => {
  const topic = "eireq/eirchess/room/abcde";
  const text = JSON.stringify({ v: 1, kind: "hi", from: "x", seat: "w" });
  const packet = publishPacket(topic, text);
  assert.equal(packet[0], 0x30);
  const read = readPublish(packet);
  assert.equal(read.topic, topic);
  assert.equal(read.text, text);
});

test("the retain flag is the low bit of the publish header", () => {
  const retained = publishPacket("a/b", "hi", true);
  const plain = publishPacket("a/b", "hi", false);
  assert.equal(retained[0], 0x31);
  assert.equal(plain[0], 0x30);
  // a retained clear is an empty payload
  const cleared = publishPacket("a/b", "", true);
  assert.equal(readPublish(cleared).text, "");
});

test("multi-byte lengths survive the variable-length header", () => {
  // 200 bytes needs two length bytes, so the reader has to walk them
  const text = "x".repeat(200);
  const packet = publishPacket("t", text);
  assert.equal(packet[1] & 0x80, 0x80);
  const read = readPublish(packet);
  assert.equal(read.topic, "t");
  assert.equal(read.text.length, 200);
});

test("a truncated packet is refused rather than read past its end", () => {
  const packet = publishPacket("eireq/eirchess/room/abcde", "hello");
  assert.equal(readPublish(packet.slice(0, 4)), null);
  assert.equal(readPublish(Uint8Array.from([0x30])), null);
});
