"""Experimental loopback-only WebSocket / HTTP3 WebTransport bridge.

Not a public relay: production needs an authenticated gateway in front of it.
No Roblox cookies, credentials, join URLs or packet contents are logged.
"""
import asyncio
import contextlib
import hashlib
import hmac
import ipaddress
import json
import os
import re
import socket
import ssl
import struct
from dataclasses import dataclass
from datetime import datetime, timezone, timedelta
from urllib.parse import urlsplit

import certifi
from aiohttp import web, WSMsgType
from aioquic.asyncio.client import connect
from aioquic.asyncio.protocol import QuicConnectionProtocol
from aioquic.h3.connection import H3Connection, H3_ALPN, H3Stream, FrameType
from aioquic.h3.events import HeadersReceived, DatagramReceived, WebTransportStreamDataReceived
from aioquic.quic.configuration import QuicConfiguration
from aioquic.quic.events import HandshakeCompleted, ConnectionTerminated, StreamReset, StopSendingReceived
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec

MAX_FRAME = 65536
MAX_QUEUE = 4 * 1024 * 1024
MAX_DATAGRAM = 1024
HOST = re.compile(r"(?:[a-z0-9-]{1,63}\.)+qdmux\.roblox\.com\Z")


class GameOutgoingQueue(asyncio.Queue):
    """Bound small-packet bursts by bytes and batch adjacent stream payloads."""
    def put_frame(self, item, size):
        if (isinstance(item, bytes) and len(item) >= 5 and item[0] == 2
                and self._queue):
            previous, previous_size = self._queue[-1]
            if (isinstance(previous, bytes) and previous[:5] == item[:5]
                    and len(previous) + len(item) - 5 <= MAX_FRAME):
                self._queue[-1] = (previous + item[5:], previous_size + size)
                return
        self.put_nowait((item, size))


@dataclass
class Target:
    host: str
    address: str
    port: int
    path: str
    pins: tuple[bytes, ...] = ()


def certificate_pins(options):
    result = []
    for item in options.get("serverCertificateHashes", []):
        if len(result) >= 4 or item.get("algorithm") != "sha-256":
            raise ValueError("Unsupported certificate pins")
        value = bytes.fromhex(item.get("value", ""))
        if len(value) != 32:
            raise ValueError("Invalid certificate pin")
        result.append(value)
    return tuple(result)


def validate_pinned_certificate(cert, pins, now=None):
    """Preserve WebTransport's explicit certificate-hash trust model."""
    if cert is None or not pins:
        raise ValueError("Certificate pin missing")
    now = now or datetime.now(timezone.utc)
    start, end = cert.not_valid_before_utc, cert.not_valid_after_utc
    if not start <= now <= end or end - start > timedelta(days=14):
        raise ValueError("Pinned certificate lifetime is invalid")
    if not isinstance(cert.public_key(), ec.EllipticCurvePublicKey):
        raise ValueError("Unsupported pinned certificate key")
    digest = hashlib.sha256(cert.public_bytes(serialization.Encoding.DER)).digest()
    if not any(hmac.compare_digest(digest, pin) for pin in pins):
        raise ValueError("Certificate pin mismatch")


async def validate_target(value, options=None):
    if not isinstance(value, str) or len(value) > 4096:
        raise ValueError("Invalid game address")
    url = urlsplit(value)
    port = url.port or 443
    if (url.scheme != "https" or url.username or url.password or url.fragment
            or not (port == 443 or 1024 <= port <= 65535) or not HOST.fullmatch(url.hostname or "")):
        raise ValueError("Only Roblox game-server HTTPS connections are allowed")
    records = await asyncio.get_running_loop().getaddrinfo(
        url.hostname, port, type=socket.SOCK_DGRAM)
    addresses = list(dict.fromkeys(row[4][0] for row in records))
    if not addresses or any(not ipaddress.ip_address(ip).is_global for ip in addresses):
        raise ValueError("Non-public game-server address")
    # Pin this resolution: aioquic connects to this address rather than resolving again.
    addresses.sort(key=lambda address: ":" in address)
    path = url.path or "/"
    if url.query:
        path += "?" + url.query
    return Target(url.hostname, addresses[0], port, path,
                  certificate_pins(options or {}))


class GameConnection(QuicConnectionProtocol):
    def __init__(self, *args, emit, pins=(), **kwargs):
        super().__init__(*args, **kwargs)
        self.http = H3Connection(self._quic, enable_webtransport=True)
        self.emit = emit
        self.pins = pins
        self.pin_error = None
        self.session = None
        self.accepted = asyncio.get_running_loop().create_future()
        self.accepted.add_done_callback(lambda f: f.exception() if not f.cancelled() else None)
        self.streams = set()
        self.ended = False
        self.forwarding = False
        self.pending = []

    def deliver(self, item):
        if self.forwarding:
            self.emit(item)
        elif len(self.pending) < 64:
            self.pending.append(item)
        else:
            self.close(error_code=0x100, reason_phrase="Receive limit")

    def start_forwarding(self):
        self.forwarding = True
        for item in self.pending:
            self.emit(item)
        self.pending.clear()

    def quic_event_received(self, event):
        if isinstance(event, HandshakeCompleted) and self.pins:
            try:
                validate_pinned_certificate(self._quic.tls._peer_certificate, self.pins)
            except ValueError:
                self.pin_error = ValueError("Game-server certificate pin validation failed")
                self.close(error_code=0x100, reason_phrase="Certificate validation failed")
                return
        if self.pin_error:
            return
        for item in self.http.handle_event(event):
            if isinstance(item, HeadersReceived) and item.stream_id == self.session:
                status = dict(item.headers).get(b":status", b"")
                if not self.accepted.done():
                    if status == b"200":
                        self.accepted.set_result(True)
                    else:
                        self.accepted.set_exception(ConnectionError("Game server rejected WebTransport status " + status.decode('ascii', errors='replace')[:3]))
            elif isinstance(item, DatagramReceived) and item.stream_id == self.session:
                if len(item.data) <= MAX_FRAME - 1:
                    self.deliver(b"\x01" + item.data)
            elif isinstance(item, WebTransportStreamDataReceived) and item.session_id == self.session:
                if item.stream_id not in self.streams:
                    self.streams.add(item.stream_id)
                    if item.stream_id > 0xFFFFFFFF:
                        self.close(error_code=0x100, reason_phrase="Stream limit")
                        continue
                    self.deliver({"type": "incoming", "streamId": item.stream_id,
                               "unidirectional": bool(item.stream_id & 2)})
                for offset in range(0, len(item.data), MAX_FRAME - 5):
                    self.deliver(b"\x02" + struct.pack("<I", item.stream_id)
                              + item.data[offset:offset + MAX_FRAME - 5])
                if item.stream_ended:
                    self.deliver(b"\x03" + struct.pack("<I", item.stream_id))
        if isinstance(event, StreamReset) and event.stream_id in self.streams:
            self.deliver(b"\x04" + struct.pack("<II", event.stream_id, event.error_code & 0xFFFFFFFF))
        if isinstance(event, StopSendingReceived) and event.stream_id in self.streams:
            self.deliver(b"\x05" + struct.pack("<II", event.stream_id, event.error_code & 0xFFFFFFFF))
        if isinstance(event, ConnectionTerminated) and not self.ended:
            self.ended = True
            if not self.accepted.done():
                self.accepted.set_exception(ConnectionError("Game transport closed"))
            self.deliver({"type": "closed", "closeCode": event.error_code & 0xFFFFFFFF})

    async def open_session(self, target):
        if self.pin_error:
            raise self.pin_error
        self.session = self._quic.get_next_available_stream_id()
        self.http.send_headers(self.session, [
            (b":method", b"CONNECT"), (b":scheme", b"https"),
            (b":authority", (target.host + (":" + str(target.port) if target.port != 443 else "")).encode()), (b":path", target.path.encode()),
            (b":protocol", b"webtransport"),
            (b"origin", b"https://main.dfe9ub9t2h0uu.amplifyapp.com"),
            (b"sec-webtransport-http3-draft", b"draft02"),
        ])
        self.transmit()
        await asyncio.wait_for(asyncio.shield(self.accepted), 15)

    def open_stream(self, unidirectional):
        if len(self.streams) >= 128:
            raise ValueError("Game stream limit reached")
        sid = self.http.create_webtransport_stream(self.session, is_unidirectional=unidirectional)
        if not unidirectional:
            # aioquic 1.3 does not record the receive side of locally-created
            # bidirectional WebTransport streams. Replies have no HTTP prefix.
            stream = self.http._stream.setdefault(sid, H3Stream(sid))
            stream.frame_type = FrameType.WEBTRANSPORT_STREAM
            stream.session_id = self.session
            stream.sending_ended = True
        self.streams.add(sid)
        self.transmit()
        return sid

    def binary(self, data):
        if not data or len(data) > MAX_FRAME:
            raise ValueError("Invalid game frame")
        if data[0] == 1:
            if len(data) - 1 > MAX_DATAGRAM:
                raise ValueError("Game datagram too large")
            self.http.send_datagram(self.session, data[1:])
        elif data[0] in (2, 3, 4, 5) and len(data) >= 5:
            sid = struct.unpack_from("<I", data, 1)[0]
            if sid not in self.streams or (sid & 2 and ((sid & 1 and data[0] != 5) or (not sid & 1 and data[0] == 5))):
                raise ValueError("Invalid outbound game stream")
            if data[0] == 2:
                pending = sum(len(s.sender._buffer) for s in self._quic._streams.values())
                if pending + len(data) > MAX_QUEUE:
                    raise ValueError("Game send buffer exhausted")
                self._quic.send_stream_data(sid, data[5:])
            elif data[0] == 3 and len(data) == 5:
                self._quic.send_stream_data(sid, b"", end_stream=True)
            elif data[0] == 4 and len(data) == 9:
                self._quic.reset_stream(sid, struct.unpack_from("<I", data, 5)[0])
            elif data[0] == 5 and len(data) == 9:
                self._quic.stop_stream(sid, struct.unpack_from("<I", data, 5)[0])
            else:
                raise ValueError("Invalid stream frame")
        else:
            raise ValueError("Invalid game frame")
        self.transmit()


@contextlib.asynccontextmanager
async def game_session(target, emit):
    config = QuicConfiguration(is_client=True, alpn_protocols=H3_ALPN,
                               server_name=target.host, max_datagram_frame_size=65536,
                               idle_timeout=30)
    if target.pins:
        # CA-less certificates are accepted ONLY after strict explicit pin validation.
        config.verify_mode = ssl.CERT_NONE
    else:
        config.load_verify_locations(cafile=certifi.where())
    async with connect(target.address, target.port, configuration=config,
                       create_protocol=lambda *a, **kw: GameConnection(*a, emit=emit, pins=target.pins, **kw)) as protocol:
        await protocol.open_session(target)
        yield protocol


def create_app(*, target_policy=validate_target, session_factory=game_session, origins=None):
    allowed = origins if origins is not None else set(os.getenv(
        "NOVA_GAME_TUNNEL_ORIGINS", "http://localhost:8780,http://127.0.0.1:8780").split(","))
    active = set()

    async def bridge(request):
        if request.headers.get("Origin") not in allowed or len(active) >= 8:
            raise web.HTTPForbidden()
        # aiohttp's uncompressed-frame check rejects equality. Keep the
        # application limit exact while allowing a full-sized wire frame.
        ws = web.WebSocketResponse(max_msg_size=MAX_FRAME + 1, heartbeat=20, compress=False)
        await ws.prepare(request)
        active.add(ws)
        # Tiny QUIC chunks can arrive in a single game-state burst. Bound memory
        # by bytes without treating a modest number of small chunks as overflow.
        # The old 4096-frame cap could disconnect a small burst even while
        # well below MAX_QUEUE. Retain the byte budget and a bounded object cap.
        outgoing = GameOutgoingQueue(maxsize=65536)
        queued_bytes = 0
        overflowing = False

        def emit(item):
            nonlocal queued_bytes, overflowing
            if overflowing:
                return
            size = len(item) if isinstance(item, bytes) else 512
            if queued_bytes + size > MAX_QUEUE or outgoing.full():
                overflowing = True
                print('Nova game tunnel receive buffer exhausted / bytes ' + str(queued_bytes)
                      + ' / frames ' + str(outgoing.qsize()), flush=True)
                asyncio.create_task(ws.close(code=1011, message=b"Game receive limit"))
                return
            queued_bytes += size
            outgoing.put_frame(item, size)

        async def sender():
            nonlocal queued_bytes
            while True:
                item, size = await outgoing.get()
                try:
                    if isinstance(item, bytes):
                        await asyncio.wait_for(ws.send_bytes(item), 10)
                    else:
                        await asyncio.wait_for(ws.send_json(item), 10)
                finally:
                    queued_bytes -= size

        send_task = asyncio.create_task(sender())
        stage = 'request'
        try:
            first = await asyncio.wait_for(ws.receive_json(), 5)
            if first.get("type") != "connect":
                raise ValueError("Expected game connection")
            stage = 'resolve'
            target = await target_policy(first.get("url"), first.get("options") or {})
            stage = 'handshake'
            async with session_factory(target, emit) as protocol:
                stage = 'connected'
                emit({"type": "ready", "maxDatagramSize": MAX_DATAGRAM})
                protocol.start_forwarding()
                async for message in ws:
                    if message.type == WSMsgType.BINARY:
                        protocol.binary(message.data)
                    elif message.type == WSMsgType.TEXT:
                        control = json.loads(message.data)
                        if control.get("type") == "open":
                            request_id = control.get("id")
                            if not isinstance(request_id, int) or not 0 <= request_id < 2**32:
                                raise ValueError("Invalid stream request")
                            sid = protocol.open_stream(control.get("unidirectional") is True)
                            emit({"type": "opened", "id": request_id, "streamId": sid,
                                  "unidirectional": control.get("unidirectional") is True})
                        elif control.get("type") == "close":
                            break
                        else:
                            raise ValueError("Invalid game command")
                    elif message.type == WSMsgType.ERROR:
                        break
                    if send_task.done():
                        await send_task
        except (ValueError, ConnectionError, OSError, asyncio.TimeoutError) as error:
            code = type(error).__name__
            print('Nova game tunnel failure: ' + stage + ' / ' + code, flush=True)
            if not ws.closed:
                with contextlib.suppress(Exception):
                    await ws.send_json({"type": "error", "code": code, "stage": stage})
        finally:
            print('Nova game tunnel closed at ' + stage + ' / websocket ' + str(ws.close_code), flush=True)
            send_task.cancel()
            with contextlib.suppress(asyncio.CancelledError, Exception):
                await send_task
            await ws.close()
            active.discard(ws)
        return ws

    app = web.Application(client_max_size=MAX_FRAME)
    app.router.add_get('/game', bridge)
    async def health(_):
        return web.json_response({"service": "nova-game-tunnel", "scope": "loopback-only"})
    app.router.add_get('/healthz', health)
    return app


if __name__ == '__main__':
    # Deliberately no public binding option until an authenticated gateway exists.
    web.run_app(create_app(), host='127.0.0.1', port=8792, access_log=None)
