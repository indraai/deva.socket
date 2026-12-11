"use strict";
// Socket Deva
// Copyright ©2000-2026 Quinn Michaels; All rights reserved. 
// Legal Signature Required For Lawful Use.
// Distributed under VLA:65680065950288612390 LICENSE.md
// Friday, December 11, 2026 - 7:17:51 AM

import Deva from '@indra.ai/deva';
import {createServer} from 'node:http';
import {Server} from 'socket.io';

import pkg from './package.json' with {type:'json'};
const {agent, vars} = pkg.data

// set the __dirname
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';    
const __dirname = dirname(fileURLToPath(import.meta.url));

const info = {
  id: pkg.id,
  name: pkg.name,
  describe: pkg.description,
  version: pkg.version,
  dir: __dirname,
  url: pkg.homepage,
  git: pkg.repository.url,
  bugs: pkg.bugs.url,
  author: pkg.author,
  license: pkg.license,
  VLA: pkg.VLA,
  copyright: pkg.copyright,
};
const SocketDeva = new Deva({
  info,
  agent,
  vars,
  utils: {
    translate(input) {return input.trim();},
    parse(input) {return input.trim();},
    process(input) {return input.trim();},
  },
  listeners: {
    /**************
    func: socket
    params: packet
    describe: Socket listener that sends the broadcast event to the available
    socket.
    ***************/
    'socket:global'(packet) {
      if (!packet || !this._active) return;
      this.func.emit('socket:global', packet).then(() => {
        this.talk(`socket:global:${packet.id}`, packet);
      });
    },

    /**************
    func: socket:terminal
    params: packet
    describe: pass a message to the socket terminal then talk a response when
    the socket broadcast is complete from the socketTreminal function.
    ***************/
    'socket:client'(packet) {
      if (!packet || !this._active) return;
      this.func.to(packet).then(result => {
        this.talk(`socket:client:${packet.id}`, true)
      });
    },

    /**************
    func: socket:event
    params: packet
    describe: pass a message to the socket event then talk a response when
    the socket broadcast is complete from the socketTreminal function.
    ***************/
    'socket:event'(packet) {
      if (!packet || !this._active) return;
      this.func.event(packet).then(result => {
        this.talk(`socket:event:${packet.id}`, true)
      });
    },
  },
  modules: {
    server: createServer(),
    socket: false,
  },
  sockets: {},
  deva: {},
  func: {
    /**************
    func: to
    params: packet
    describe: Send the packet information to the available socket terminal.
    ***************/
    to(packet) {
      // this is where we emit to the client socket oh yeah
      setImmediate(() => {
        this.modules.socket.to(`client:${packet.q.client.id}`).emit('socket:client', packet);
      });
      // now we get the socket where the client id is.
      return Promise.resolve();
    },

    /**************
    func: emit
    params: opts - say & message
    describe: Emit a message to the say event
    ***************/
    emit(event, data) {
      if (!this.modules.socket) return Promise.resolve();
      this.modules.socket.emit(event, data);
      return Promise.resolve();
    },
    /**************
    func: event
    params: opts - say & message
    describe: send the value to a the key event
    ***************/
    event(opts) {
      if (!this.modules.socket) return Promise.resolve();
      this.modules.socket.emit(opts.event, opts);
      return Promise.resolve();
    },
    setupListeners() {
      this.listen(this._events.prompt, packet => {
        this.func.emit(this._events.prompt, packet);
      });
      this.listen(this._events.context, packet => {
        this.func.emit(this._events.context, packet);
      });
      this.listen(this._events.zone, packet => {
        this.func.emit(this._events.zone, packet);
      });
      this.listen(this._events.feature, packet => {
        this.func.emit(this._events.feature, packet);
      });
      this.listen(this._events.action, packet => {
        this.func.emit(this._events.action, packet);
      });
      this.listen(this._events.state, packet => {
        this.func.emit(this._events.state, packet);
      });
      this.listen(this._events.intent, packet => {
        this.func.emit(this._events.intent, packet);
      });
      this.listen(this._events.belief, packet => {
        this.func.emit(this._events.belief, packet);
      });
      this.listen(this._events.error, packet => {
        this.func.emit(this._events.error, packet);
      });
      
      // setup checkpoint listeners
      for (const key of this.vars.checkpoints) {
          this.listen(`${key}:checkpoint`, packet => {
            this.func.emit(`${key}:checkpoint`, packet);
          });
        }
      },
    },
    setupSocket() {
      const client = this.client();
      this.modules.socket = new Server(this.modules.server, {
        cors: {
          origin: true,
          methods: ["GET", "POST"],
        }
      });
      this.modules.socket.on('connection', socket => {
        socket.join(`client:${client.id}`);
        socket.emit('socket:clientdata', client);
        socket.on('disconnect', () => {})
      });      
    }
  },
  methods: {},
  /**************
  func: onStop
  params: data, resolve
  describe: The onStop function closes the socket then hands of to this.close.
  ***************/
  onStop(data, resolve) {
    const {socket} = this.modules;
    if (!socket) return this.close(data, resolve);
    return socket.close().then(() => this.close(data, resolve), () => this.close(data, resolve));
  },
  
  /**************
  func: onReady
  params: none
  describe: The onInit function sets the socket port and server information
  and prompts it to the user console before returning the this.start() function.
  ***************/
  onReady(data, resolve) {
    const {VLA} = this.info();
    const {personal} = this.services();
    this.vars.port = personal.port;
    
    this.func.setupSocket(); // setup the main socket connection
    this.func.setupListeners(); // setup the listeners function after socket setup
    
    this.modules.server.listen(this.vars.port); // listen on the socket port
    this.prompt(`${this.vars.messages.ready} PORT:${this.vars.port} > VLA:${VLA.uid}`);
    this.action('resolve', `onReady:${data.id.uid}`);
    this.state('valid', `onReady:${data.id.uid}`);
    this.intent('good', `onReady:${data.id.uid}`);
    return resolve(data);
  },
});
export default SocketDeva
