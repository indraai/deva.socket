# Socket Deva

[![npm](https://img.shields.io/npm/v/@indra.ai/deva.socket)](https://www.npmjs.com/package/@indra.ai/deva.socket) [![Tests](https://github.com/indraai/deva.socket/actions/workflows/test.yml/badge.svg)](https://github.com/indraai/deva.socket/actions/workflows/test.yml)

Socket Deva is the socket agent for Indra.ai and Deva.world. Its agent key is `socket`. It runs a socket.io server, sends broadcasts to the clients connected to it, and relays the Deva Core events to those clients. Socket Deva sends to its clients; it does not take commands from them.

## Requirements

- Node.js `>=24.23.0` with npm `>=9.5.1`, the same as Deva Core. Socket Deva's `package.json` sets no `engines` of its own.
- A project with `"type": "module"` in its `package.json`. Socket Deva is an ES module.
- `@indra.ai/deva` (Deva Core), `socket.io` and `socket.io-client`. All install with Socket Deva.

## Install

```bash
npm i @indra.ai/deva.socket
```

```js
import SocketDeva from '@indra.ai/deva.socket';
```

## Port

Socket Deva listens on the port in the client you pass to `init()`. When it reaches ready, `onReady` reads the services feature and uses `services.devas.socket.port`. The port comes from the services data of each install, so each install picks its own port. For example, the checkpoint installs can each use one of the ports 9001 to 9035. Nothing in Socket Deva hardcodes a port.

```json
"features": {
	"services": {
		"concerns": [],
		"devas": {
			"socket": {
				"port": 9001
			}
		}
	}
}
```

The agent license is read from `features.license.devas.socket`, the same as the other Feature Devas.

When it is ready, Socket Deva prompts its ready message with the port and its VLA uid:

```
🧦 Socket Deva Ready PORT:<port> > VLA:<uid>
```

## Outbound communication

Socket Deva sends events out to its connected clients. On connect, a client is placed in a room named `client:<client id>` and is sent the client data as `socket:clientdata`. The only socket event Socket Deva registers from a client is `disconnect`, and it does nothing with it. Clients receive; they do not send requests back through the socket.

## Socket events

Other Devas reach Socket Deva by talking events on the Deva event bus. Each listener ignores an empty packet or a Socket Deva that is not active.

| Talk event | Goes out as | Sent to | Reply talked |
|---|---|---|---|
| `socket:global` | `socket:global` with the packet | every connected client | `socket:global:<packet.id>` with the packet |
| `socket:event` | `packet.event`, a custom event name, with the packet | every connected client | `socket:event:<packet.id>` with `true` |
| `socket:client` | `socket:client` with the packet | the room `client:<packet.q.client.id>` | `socket:client:<packet.id>` with `true` |

```js
SocketDeva.talk('socket:global', {id: 'g1', text: 'hello'});
SocketDeva.talk('socket:event', {id: 'e1', event: 'my:event', text: 'custom'});
SocketDeva.talk('socket:client', {id: 'c1', q: {client: SocketDeva.client()}, text: 'to this client'});
```

A client receives them like this:

```js
import {io} from 'socket.io-client';
const socket = io('http://127.0.0.1:<port>');
socket.on('socket:clientdata', client => console.log(client));
socket.on('socket:global', packet => console.log(packet));
socket.on('my:event', packet => console.log(packet));
socket.on('socket:client', packet => console.log(packet));
```

## Deva Core relays

When Socket Deva reaches ready, it listens on nine Deva Core events, using the names in `this._events`, and sends each packet out to every connected client under the same name:

- `this._events.prompt` (`devacore:prompt`)
- `this._events.context` (`devacore:context`)
- `this._events.zone` (`devacore:zone`)
- `this._events.feature` (`devacore:feature`)
- `this._events.action` (`devacore:action`)
- `this._events.state` (`devacore:state`)
- `this._events.intent` (`devacore:intent`)
- `this._events.belief` (`devacore:belief`)
- `this._events.error` (`devacore:error`)

```js
socket.on('devacore:state', packet => console.log(packet));
```

## Stop

When Socket Deva stops, `onStop` closes the socket.io server, which also closes the http server and frees the port, and then hands off to `this.close`. If the socket is already gone, it goes straight to `this.close`.

## Testing

```bash
npm ci
npm test
```

`npm test` runs `node --test`. The tests are in `index.test.js`. They start Socket Deva on a fixed local test port set in the test client, connect a real socket.io client, check the three broadcasts and their replies, check all nine Deva Core relays, and check that `stop()` frees the port.

The GitHub Actions workflow `.github/workflows/test.yml` runs the same tests on Node 24.

## Files

| File | What it is |
|---|---|
| `index.js` | The Socket Deva. |
| `index.test.js` | The tests. |
| `package.json` | The package, its VLA and the agent data. |
| `.github/workflows/test.yml` | The test workflow. |
| `help/` | The help pages. |
| `assets/` | The emoji, avatar, background and image files. |
| `LICENSE.md` | The license. |

Copyright ©2000-2025 Quinn Michaels; All rights reserved.  
Owner Signature Required For Lawful Use.  
Distributed under VLA:65680065950288612390 LICENSE.md  
Friday, December 11, 2026 - 7:17:51 AM PST
