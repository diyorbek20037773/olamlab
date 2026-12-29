"""Berilgan DNS serverdan A yozuvni so'raydi: dns.py nom server. Kesh orqali eski javob kelmasligi uchun."""
import socket
import struct
import sys

name, server = sys.argv[1:3]
q = struct.pack('>6H', 4242, 256, 1, 0, 0, 0) + b''.join(bytes([len(p)]) + p.encode() for p in name.split('.')) + b'\0' + struct.pack('>2H', 1, 1)
with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
    s.settimeout(5)
    s.sendto(q, (server, 53))
    r = s.recv(1024)
at, out = len(q), []
for _ in range(struct.unpack('>H', r[6:8])[0]):
    while r[at] and r[at] < 192:
        at += r[at] + 1
    at += 2 if r[at] >= 192 else 1
    kind, _, _, size = struct.unpack('>2HIH', r[at:at + 10])
    at += 10
    if kind == 1:
        out.append(socket.inet_ntoa(r[at:at + 4]))
    at += size
print(','.join(out))
