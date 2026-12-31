"""Run with python tests/recovery.py against disposable Compose and Moto."""
import ipaddress
import os
import tempfile
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
import subprocess
import sys
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

import boto3
from moto import mock_aws

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "deploy"))
import backup


def tls(root):
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    name = x509.Name([x509.NameAttribute(x509.NameOID.COMMON_NAME, "localhost")])
    now = datetime.now(timezone.utc)
    cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name)
            .public_key(key.public_key()).serial_number(x509.random_serial_number())
            .not_valid_before(now - timedelta(minutes=5))
            .not_valid_after(now + timedelta(hours=1))
            .add_extension(x509.SubjectAlternativeName([
                x509.IPAddress(ipaddress.ip_address("127.0.0.1"))]), critical=False)
            .sign(key, hashes.SHA256()))
    (root / "cert.pem").write_bytes(cert.public_bytes(serialization.Encoding.PEM))
    (root / "key.pem").write_bytes(key.private_bytes(
        serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption()))
    template = Path("nginx.conf").read_text()
    (root / "nginx.conf").write_text(template.replace("listen 8080;", """listen 8080;
        listen 8443 ssl;
        ssl_certificate /tls/cert.pem;
        ssl_certificate_key /tls/key.pem;"""))
    os.environ.update(RECOVERY_TLS=str(root), NODE_EXTRA_CA_CERTS=str(root / "cert.pem"))


def compose(*args):
    subprocess.run(["docker", "compose", *args], check=True)


def build_image(revision, target, image):
    with tempfile.TemporaryDirectory() as source:
        archive = Path(source) / "release.tar"
        subprocess.run(["git", "archive", "--output", str(archive), revision], check=True)
        with archive.open("rb") as context:
            subprocess.run(["docker", "build", "--target", target, "-t", image, "-"], stdin=context, check=True)


@mock_aws
def test_backups():
    project = "recovery-" + uuid.uuid4().hex
    os.environ.update(COMPOSE_FILE=os.pathsep.join(["compose.yaml", "tests/recovery.yaml"]),
                      COMPOSE_PROJECT_NAME=project, RECOVERY_IMAGE=project, PAYLOAD_SECRET=uuid.uuid4().hex,
                      EDITOR_PASSWORD=uuid.uuid4().hex, BACKUP_BUCKET=project)
    s3 = boto3.client("s3", region_name="us-east-1")
    s3.create_bucket(Bucket=project)
    try:
        build_image("b9cb0c7", "base", project + "-old:init")
        os.environ["RECOVERY_INIT"] = project + "-old:init"
        compose("run", "--rm", "init")
        compose("build", "worker")
        now = datetime.now(timezone.utc)
        for day in range(8):
            backup.save(s3, "daily", now - timedelta(days=7-day))
        before = backup.save(s3, "upgrade", now)
        keys = [item["Key"] for item in s3.list_objects_v2(Bucket=project)["Contents"]]
        assert len(keys) == 8 and before in keys
        assert all((now-timedelta(days=7)).date().isoformat() not in key for key in keys)
        old = subprocess.check_output([sys.executable, "deploy/backup.py", "inspect"])
        os.environ["RECOVERY_INIT"] = project + "-init:latest"
        compose("run", "--build", "--rm", "init")
        migrated = subprocess.check_output([sys.executable, "deploy/backup.py", "inspect"])
        assert migrated != old
        isolated = backup.restore(s3, before)
        try:
            assert isolated != project
            assert backup.inspect(project) == backup.inspect(isolated)
            restored = subprocess.check_output([sys.executable, "deploy/backup.py", "inspect"],
                                               env=dict(os.environ, COMPOSE_PROJECT_NAME=isolated))
            assert old == restored
        finally:
            compose("-p", isolated, "down", "-v")
    finally:
        compose("down", "-v", "--rmi", "local")
        subprocess.run(["docker", "image", "rm", project + "-old:init"], check=False)


if __name__ == "__main__":
    temporary = tempfile.TemporaryDirectory()
    tls(Path(temporary.name))
    test_backups()
    from moto.server import ThreadedMotoServer

    server = ThreadedMotoServer(ip_address="127.0.0.1", port=0)
    server.start()
    os.environ["COMPOSE_FILE"] = os.pathsep.join(["compose.yaml", "tests/recovery.yaml"])
    previous = "recovery-" + uuid.uuid4().hex
    try:
        os.environ.update(
            AWS_ACCESS_KEY_ID="test", AWS_SECRET_ACCESS_KEY="test",
            AWS_DEFAULT_REGION="us-east-1",
            AWS_ENDPOINT_URL="http://127.0.0.1:" + str(server.get_host_and_port()[1]),
            BACKUP_BUCKET="test-" + uuid.uuid4().hex,
            TEST_RECOVERY="1", RECOVERY_IMAGE="recovery-" + uuid.uuid4().hex, PYTHON=sys.executable,
            PYTHONPATH=os.pathsep.join(sys.path),
        )
        boto3.client("s3").create_bucket(Bucket=os.environ["BACKUP_BUCKET"])
        os.environ["RECOVERY_PREVIOUS"] = previous
        for service in ("cms", "worker"):
            build_image("41edfc4", service, previous + "-" + service + ":test")
        subprocess.run(["node", "--test", "tests/publication.test.mjs"], check=True)
    finally:
        for service in ("cms", "worker"):
            subprocess.run(["docker", "image", "rm", previous + "-" + service + ":test"], check=False)
        server.stop()
        temporary.cleanup()
