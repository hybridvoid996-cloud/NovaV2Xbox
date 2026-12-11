import asyncio
import hashlib
import importlib.util
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch, AsyncMock
from types import SimpleNamespace
import struct
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from aiohttp import web, ClientSession
from aioquic.asyncio import serve
from aioquic.asyncio.protocol import QuicConnectionProtocol
from aioquic.h3.connection import H3Connection, H3_ALPN
from aioquic.h3.events import HeadersReceived, DatagramReceived, WebTransportStreamDataReceived
from aioquic.quic.configuration import QuicConfiguration
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import NameOID

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('nova_game_bridge', ROOT/'server/game-tunnel/bridge.py')
bridge=importlib.util.module_from_spec(spec)
import sys
sys.modules[spec.name]=bridge
spec.loader.exec_module(bridge)


class Echo(QuicConnectionProtocol):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,**kwargs)
        self.http=H3Connection(self._quic,enable_webtransport=True)
        self.replies={}

    def quic_event_received(self,event):
        for item in self.http.handle_event(event):
            if isinstance(item,HeadersReceived):
                self.http.send_headers(item.stream_id,[(b':status',b'200')])
            elif isinstance(item,DatagramReceived):
                self.http.send_datagram(item.stream_id,b'x'*1100 if item.data==b'larger incoming datagram' else item.data)
            elif isinstance(item,WebTransportStreamDataReceived):
                sid=item.stream_id
                if sid&2:
                    if sid not in self.replies:
                        self.replies[sid]=self.http.create_webtransport_stream(item.session_id,is_unidirectional=True)
                    sid=self.replies[sid]
                self._quic.send_stream_data(sid,item.data,end_stream=item.stream_ended)
        self.transmit()


class RelayTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.temp=tempfile.TemporaryDirectory()
        key=ec.generate_private_key(ec.SECP256R1())
        name=x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,'relay-test')])
        now=datetime.now(timezone.utc)
        self.cert=(x509.CertificateBuilder().subject_name(name).issuer_name(name)
                   .public_key(key.public_key()).serial_number(x509.random_serial_number())
                   .not_valid_before(now-timedelta(minutes=1)).not_valid_after(now+timedelta(days=2))
                   .sign(key,hashes.SHA256()))
        pem=Path(self.temp.name)/'cert.pem';private=Path(self.temp.name)/'key.pem'
        pem.write_bytes(self.cert.public_bytes(serialization.Encoding.PEM))
        private.write_bytes(key.private_bytes(serialization.Encoding.PEM,serialization.PrivateFormat.PKCS8,serialization.NoEncryption()))
        config=QuicConfiguration(is_client=False,alpn_protocols=H3_ALPN,max_datagram_frame_size=65536)
        config.load_cert_chain(str(pem),str(private))
        self.quic=await serve('127.0.0.1',0,configuration=config,create_protocol=Echo)
        port=self.quic._transport.get_extra_info('sockname')[1]
        async def test_target(url,options):
            # Dependency injection exists only in this test, never as a public runtime option.
            return bridge.Target('relay-test.qdmux.roblox.com','127.0.0.1',port,'/game',bridge.certificate_pins(options))
        self.runner=web.AppRunner(bridge.create_app(target_policy=test_target))
        await self.runner.setup();site=web.TCPSite(self.runner,'127.0.0.1',0);await site.start()
        self.url='ws://127.0.0.1:'+str(site._server.sockets[0].getsockname()[1])+'/game'
        self.pin=hashlib.sha256(self.cert.public_bytes(serialization.Encoding.DER)).hexdigest()

    async def asyncTearDown(self):
        await self.runner.cleanup();self.quic.close();await asyncio.sleep(0.1);self.temp.cleanup()

    async def node(self,pin,mode):
        process=await asyncio.create_subprocess_exec('node',str(ROOT/'tests/roblox-game-tunnel-client.mjs'),self.url,pin,mode,
                                                   stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.PIPE,cwd=ROOT)
        capture=asyncio.create_task(process.communicate())
        try:
            out,err=await asyncio.wait_for(asyncio.shield(capture),25)
        except asyncio.TimeoutError:
            process.kill();out,err=await capture
            self.fail('Relay round trip stalled: '+(out+err).decode())
        self.assertEqual(process.returncode,0,(out+err).decode())
        print(out.decode().strip())

    async def test_real_quic_round_trip(self):
        await self.node(self.pin,'echo')

    async def test_wrong_certificate_is_rejected(self):
        await self.node('00'*32,'bad-pin')

    async def test_unrelated_websites_cannot_use_bridge(self):
        async with ClientSession() as client:
            response=await client.get(self.url.replace('ws:','http:'),headers={'Origin':'https://unrelated.example'})
            self.assertEqual(response.status,403)

    async def test_arbitrary_destinations_rejected_before_dns(self):
        for url in ['https://example.com/','https://127.0.0.1/','http://abc.qdmux.roblox.com/',
                    'https://abc.qdmux.roblox.com:22/','https://user@abc.qdmux.roblox.com/',
                    'https://abc.qdmux.roblox.com.evil.test/']:
            with self.assertRaises(ValueError):await bridge.validate_target(url)

    async def test_roblox_assigned_game_port_is_preserved(self):
        resolver=AsyncMock(return_value=[(2,2,17,'',('8.8.8.8',64292))])
        with patch.object(asyncio.get_running_loop(),'getaddrinfo',resolver):
            target=await bridge.validate_target('https://abc.qdmux.roblox.com:64292/game?session=test')
        self.assertEqual(target.port,64292)
        self.assertEqual(target.path,'/game?session=test')
        resolver.assert_awaited_once_with('abc.qdmux.roblox.com',64292,type=bridge.socket.SOCK_DGRAM)

    async def test_incoming_stream_cancel_stops_reading_instead_of_resetting_write(self):
        calls=[]
        quic=SimpleNamespace(_streams={},stop_stream=lambda sid,code:calls.append(('stop',sid,code)),reset_stream=lambda sid,code:calls.append(('reset',sid,code)))
        protocol=SimpleNamespace(streams={2,3},_quic=quic,transmit=lambda:None)
        bridge.GameConnection.binary(protocol,b'\x05'+struct.pack('<II',3,0))
        bridge.GameConnection.binary(protocol,b'\x04'+struct.pack('<II',2,0))
        self.assertEqual(calls,[('stop',3,0),('reset',2,0)])
        with self.assertRaises(ValueError):bridge.GameConnection.binary(protocol,b'\x04'+struct.pack('<II',3,0))
        with self.assertRaises(ValueError):bridge.GameConnection.binary(protocol,b'\x05'+struct.pack('<II',2,0))

    async def test_small_packet_burst_does_not_close_the_websocket(self):
        async def target(url,options):return bridge.Target('test.qdmux.roblox.com','127.0.0.1',443,'/game')
        @asynccontextmanager
        async def session(target,emit):
            # Real startup bursts exceeded the old 4096-frame count while
            # remaining comfortably inside the byte budget.
            yield SimpleNamespace(start_forwarding=lambda:[emit(b'\x01game') for _ in range(5000)])
        runner=web.AppRunner(bridge.create_app(target_policy=target,session_factory=session))
        await runner.setup();site=web.TCPSite(runner,'127.0.0.1',0);await site.start()
        try:
            async with ClientSession() as client:
                async with client.ws_connect('http://127.0.0.1:'+str(site._server.sockets[0].getsockname()[1])+'/game',headers={'Origin':'http://localhost:8780'}) as socket:
                    await socket.send_json({'type':'connect','url':'https://test.qdmux.roblox.com/game'})
                    self.assertEqual((await socket.receive_json(timeout=3))['type'],'ready')
                    for _ in range(5000):self.assertEqual((await socket.receive(timeout=3)).data,b'\x01game')
                    self.assertFalse(socket.closed)
                    await socket.send_json({'type':'close'})
        finally:await runner.cleanup()

    async def test_adjacent_stream_chunks_are_batched_without_crossing_streams(self):
        queue=bridge.GameOutgoingQueue(maxsize=65536)
        header=b'\x02'+struct.pack('<I',4)
        for _ in range(5000):queue.put_frame(header+b'ab',7)
        other=b'\x02'+struct.pack('<I',8)+b'next'
        queue.put_frame(other,len(other))
        first,cost=queue.get_nowait()
        self.assertEqual(first,header+b'ab'*5000)
        self.assertEqual(cost,35000)
        self.assertEqual(queue.get_nowait()[0],other)

    async def test_stream_batches_stay_within_wire_frame_limit(self):
        queue=bridge.GameOutgoingQueue(maxsize=65536)
        frame=b'\x02'+struct.pack('<I',4)+b'x'*40000
        queue.put_frame(frame,len(frame));queue.put_frame(frame,len(frame))
        self.assertEqual(queue.qsize(),2)
        while not queue.empty():self.assertLessEqual(len(queue.get_nowait()[0]),bridge.MAX_FRAME)

    async def test_pinned_certificate_lifetime_and_digest(self):
        bridge.validate_pinned_certificate(self.cert,(bytes.fromhex(self.pin),))
        with self.assertRaises(ValueError):bridge.validate_pinned_certificate(self.cert,(b'\0'*32,))
        with self.assertRaises(ValueError):bridge.validate_pinned_certificate(self.cert,(bytes.fromhex(self.pin),),datetime.now(timezone.utc)+timedelta(days=3))


if __name__=='__main__':unittest.main(verbosity=2)
