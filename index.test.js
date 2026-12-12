"use strict";
// Socket Deva Test File
// Copyright ©2000-2026 Quinn Michaels; All rights reserved. 
// Owner Signature Required For Lawful Use.
// Distributed under VLA:65680065950288612390 LICENSE.md
// Friday, December 11, 2026 - 7:17:51 AM PST

// run with: node --test
// The tests start the Socket Deva on a fixed local port and use a real socket.io-client against it.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import {io} from 'socket.io-client';
import Deva from '@indra.ai/deva';
import core from '@indra.ai/deva/package.json' with {type:'json'};
import pkg from './package.json' with {type:'json'};
import SOCKET from './index.js';

const PORT = 19117;
const WAIT = 3000;
const RELAYS = ['prompt', 'context', 'zone', 'feature', 'action', 'state', 'intent', 'belief', 'error'];

// stub client built in code: the core VLA for the core check, the agent VLA for Socket Deva
// and the services port for the socket agent.
const client = (agentVLA = pkg.VLA, port = PORT) => ({
  id: '00000000000000000000',
  key: 'client',
  VLA: structuredClone(core.VLA),
  prompt: {
    emoji: '🧪',
    text: 'client',
    colors: {
      label: {R: 2, G: 229, B: 77},
      text: {R: 2, G: 229, B: 77},
    },
  },
  profile: {
    id: '00000000000000000000',
    name: 'Test Client',
    describe: 'Test client for Socket Deva',
    lang: 'en',
    locale: 'en-US',
    currency: 'USD',
  },
  features: {
    license: {
      concerns: [],
      global: [],
      devas: {
        socket: structuredClone(agentVLA),
      },
    },
    services: {
      concerns: [],
      global: {},
      devas: {
        socket: {port},
      },
    },
  },
});

// wait for one event on an emitter, optionally the first one that passes the filter.
const waitFor = (emitter, evt, filter = () => true) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => {
    emitter.off(evt, handler);
    reject(new Error(`timed out waiting for ${evt}`));
  }, WAIT);
  const handler = (...args) => {
    if (!filter(...args)) return;
    clearTimeout(timer);
    emitter.off(evt, handler);
    resolve(args[0]);
  };
  emitter.on(evt, handler);
});

// check if something can bind to the port right now.
const portFree = port => new Promise(resolve => {
  const probe = net.createServer();
  probe.once('error', () => resolve(false));
  probe.listen(port, () => probe.close(() => resolve(true)));
});

let observer = false; // the socket.io-client the broadcast tests listen with.
let server = false; // the http server, kept because the modules are cleared on stop.
const prompts = [];

after(async () => {
  if (observer) observer.close();
  if (SOCKET._active) await SOCKET.stop();
});

test('socket builds as a Deva and waits offline before init', async () => {
  assert.ok(SOCKET instanceof Deva, 'the export is a Deva');
  assert.equal(await SOCKET.stop(), SOCKET._messages.offline, 'stop before init answers offline');
  assert.equal(SOCKET.vars.port, false, 'the port is not set before init');
  assert.equal(typeof SOCKET.vars.messages.ready, 'string', 'vars.messages.ready');
  for (const key of ['socket:global', 'socket:client', 'socket:event']) {
    assert.equal(typeof SOCKET.listeners[key], 'function', `listener ${key}`);
  }
  for (const key of ['to', 'emit', 'event', 'setupSocket', 'setupListeners']) {
    assert.equal(typeof SOCKET.func[key], 'function', `func.${key}`);
  }
});

test('socket comes online and listens on the services port', async () => {
  SOCKET.events.on(SOCKET._events.prompt, packet => prompts.push(packet.text)); // events.on, because listen() would replace the relay listener.
  const data = await SOCKET.init(client());
  assert.equal(typeof data.ready, 'number', 'reaches ready');
  assert.equal(typeof data.id.uid, 'string', 'uid');
  server = SOCKET.modules.server;
  assert.equal(SOCKET.vars.port, PORT, 'onReady sets the port from services');
  assert.equal(server.listening, true, 'the http server is listening');
  assert.equal(server.address().port, PORT, 'on the services port');
  assert.equal(await portFree(PORT), false, 'the port is taken');
  assert.ok(prompts.includes(`${SOCKET.vars.messages.ready} PORT:${PORT} > VLA:${pkg.VLA.uid}`), 'onReady prompts the ready message');
});

test('socket agent matches the package', () => {
  const agent = SOCKET.agent();
  assert.equal(agent.key, 'socket');
  assert.equal(agent.id, pkg.id);
  assert.equal(agent.profile.id, pkg.id);
  assert.equal(agent.profile.name, 'Socket Deva');
  assert.equal(agent.profile.owner, 'Quinn Michaels');
});

test('socket utils answer with trimmed text', () => {
  const {translate, parse, process} = SOCKET.utils;
  for (const util of [translate, parse, process]) assert.equal(util('  hello  '), 'hello');
});

test('a socket.io client connects and gets socket:clientdata', async () => {
  observer = io(`http://127.0.0.1:${PORT}`, {transports: ['websocket'], reconnection: false});
  const clientdata = waitFor(observer, 'socket:clientdata');
  await waitFor(observer, 'connect');
  assert.equal(observer.connected, true, 'connected');
  const data = await clientdata;
  assert.equal(data.id, '00000000000000000000', 'client id');
  assert.equal(data.key, 'client', 'client key');
  assert.equal(data.profile.name, 'Test Client', 'client profile');
  for (const t of ['md5', 'sha256', 'sha512']) assert.equal(typeof data[t], 'string', `${t} hash on the client data`);
});

test('socket:global broadcasts the packet and replies', async () => {
  const packet = {id: 'global-1', text: 'global broadcast'};
  const received = waitFor(observer, 'socket:global', p => p.id === packet.id);
  const replied = waitFor(SOCKET.events, `socket:global:${packet.id}`);
  SOCKET.talk('socket:global', packet);
  assert.deepEqual(await received, packet, 'the client receives the packet');
  assert.deepEqual(await replied, packet, 'the reply talks the packet back');
});

test('socket:event broadcasts under the custom event name and replies', async () => {
  const packet = {id: 'event-1', event: 'test:custom', text: 'custom event'};
  const received = waitFor(observer, 'test:custom', p => p.id === packet.id);
  const replied = waitFor(SOCKET.events, `socket:event:${packet.id}`);
  SOCKET.talk('socket:event', packet);
  assert.deepEqual(await received, packet, 'the client receives the packet under packet.event');
  assert.equal(await replied, true, 'the reply talks true');
});

test('socket:client broadcasts to the client room and replies', async () => {
  const packet = {id: 'client-1', q: {client: SOCKET.client()}, text: 'client room'};
  const received = waitFor(observer, 'socket:client', p => p.id === packet.id);
  const replied = waitFor(SOCKET.events, `socket:client:${packet.id}`);
  SOCKET.talk('socket:client', packet);
  assert.deepEqual(await received, packet, 'the client receives the packet');
  assert.equal(await replied, true, 'the reply talks true');
});

// each relay listens on the name in this._events and emits under the same name.
for (const key of RELAYS) {
  test(`devacore ${key} relays under this._events.${key}`, async () => {
    const evt = SOCKET._events[key];
    assert.equal(typeof evt, 'string', `this._events.${key}`);
    const packet = {id: `relay-${key}`, text: `relay ${key}`};
    const received = waitFor(observer, evt, p => p.id === packet.id);
    SOCKET.talk(evt, packet);
    assert.deepEqual(await received, packet, `the client receives ${evt}`);
  });
}

test('socket stops, closes the clients and frees the port', async () => {
  assert.equal(await portFree(PORT), false, 'the port is taken before stop');
  const closed = waitFor(observer, 'disconnect');
  const data = await SOCKET.stop();
  assert.equal(typeof data.stop, 'number', 'stop resolves with the stop data');
  assert.equal(SOCKET._active, false, 'the Deva is offline');
  assert.equal(server.listening, false, 'the http server is closed');
  await closed;
  assert.equal(observer.connected, false, 'the client is disconnected');
  assert.equal(await portFree(PORT), true, 'the port is free again');
});
