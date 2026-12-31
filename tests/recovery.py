"""Run with python tests/recovery.py against disposable Compose and Moto."""
import os
import subprocess
import sys
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

import boto3
from moto import mock_aws

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "deploy"))
import backup


def compose(*args):
    subprocess.run(["docker", "compose", *args], check=True)


@mock_aws
def test_backups():
    project = "recovery-" + uuid.uuid4().hex
    os.environ.update(COMPOSE_FILE=os.pathsep.join(["compose.yaml", "tests/recovery.yaml"]),
                      COMPOSE_PROJECT_NAME=project, PAYLOAD_SECRET=uuid.uuid4().hex,
                      EDITOR_PASSWORD=uuid.uuid4().hex, BACKUP_BUCKET=project)
    s3 = boto3.client("s3", region_name="us-east-1")
    s3.create_bucket(Bucket=project)
    try:
        compose("run", "--build", "--rm", "init")
        compose("build", "worker")
        now = datetime.now(timezone.utc)
        for day in range(8):
            backup.save(s3, "daily", now - timedelta(days=7-day))
        before = backup.save(s3, "upgrade", now)
        keys = [item["Key"] for item in s3.list_objects_v2(Bucket=project)["Contents"]]
        assert len(keys) == 8 and before in keys
        assert all((now-timedelta(days=7)).date().isoformat() not in key for key in keys)
        isolated = backup.restore(s3, before)
        try:
            assert isolated != project
            assert backup.inspect(project) == backup.inspect(isolated)
        finally:
            compose("-p", isolated, "down", "-v")
    finally:
        compose("down", "-v", "--rmi", "local")


if __name__ == "__main__":
    test_backups()
    from moto.server import ThreadedMotoServer

    server = ThreadedMotoServer(ip_address="127.0.0.1", port=0)
    server.start()
    try:
        os.environ.update(
            AWS_ACCESS_KEY_ID="test", AWS_SECRET_ACCESS_KEY="test",
            AWS_DEFAULT_REGION="us-east-1",
            AWS_ENDPOINT_URL="http://127.0.0.1:" + str(server.get_host_and_port()[1]),
            BACKUP_BUCKET="test-" + uuid.uuid4().hex,
            TEST_RECOVERY="1", PYTHON=sys.executable,
            PYTHONPATH=os.pathsep.join(sys.path),
        )
        boto3.client("s3").create_bucket(Bucket=os.environ["BACKUP_BUCKET"])
        subprocess.run(["node", "--test", "tests/publication.test.mjs"], check=True)
    finally:
        server.stop()
