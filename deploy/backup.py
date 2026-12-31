"""Compose data snapshots. Run from the directory containing compose.yaml."""
import argparse
from contextlib import closing
import hashlib
import os
import re
import sqlite3
import subprocess
import tarfile
import tempfile
import uuid
from datetime import datetime, timezone
from pathlib import Path

PREFIX = "anfisa-soul-bears/"
DAILY = re.compile(PREFIX + r"daily/\d{4}-\d{2}-\d{2}\.tar")
UPGRADE = re.compile(PREFIX + r"upgrade/[0-9a-f]{32}\.tar")


def compose(project, *args, **options):
    command = ["docker", "compose"]
    if project:
        command.extend(["-p", project])
    return subprocess.run(command + list(args), check=True, **options)


def snapshot(project, archive):
    services = compose(project, "ps", "--status", "running", "--services",
                       stdout=subprocess.PIPE).stdout.splitlines()
    if set(services) & {b"worker", b"cms", b"init"}:
        raise RuntimeError("Остановите все процессы записи")
    compose(project, "run", "--rm", "--no-deps", "-T", "--entrypoint", "tar",
            "worker", "-C", "/data", "-cf", "-", ".", stdout=archive)
    archive.seek(0)
    with tempfile.TemporaryDirectory() as tmp, tarfile.open(fileobj=archive) as tar:
        for member in tar:
            if not (member.isdir() or member.isfile()) or Path(member.name).is_absolute() or ".." in Path(member.name).parts:
                raise RuntimeError("Небезопасный архив")
            if member.name.startswith("./atelier.db"):
                tar.extract(member, tmp)
        root = Path(tmp)
        db = root / "atelier.db"
        if not db.is_file():
            raise RuntimeError("Нет базы")
        with closing(sqlite3.connect(db)) as connection:
            if connection.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                raise RuntimeError("Ошибка SQLite")
            jobs = connection.execute(
                "SELECT id, task_slug, processing, has_error, completed_at "
                "FROM payload_jobs ORDER BY id").fetchall()
            for name, in connection.execute("SELECT filename FROM media"):
                if "./media/" + name not in tar.getnames():
                    raise RuntimeError("Нет оригинала")
    archive.seek(0)
    return jobs


def inspect(project):
    with tempfile.TemporaryFile() as archive:
        return snapshot(project, archive)


def checksum(archive):
    archive.seek(0)
    result = hashlib.file_digest(archive, "sha256").hexdigest()
    archive.seek(0)
    return result


def save(s3, kind, now):
    bucket = os.environ["BACKUP_BUCKET"]
    key = PREFIX + ("daily/" + now.date().isoformat() if kind == "daily"
                    else "upgrade/" + uuid.uuid4().hex) + ".tar"
    with tempfile.TemporaryFile() as archive:
        jobs = snapshot(None, archive)
        if any(job[2] for job in jobs):
            raise RuntimeError("Сначала сверить прерванное задание")
        s3.upload_fileobj(archive, bucket, key,
                          ExtraArgs={"Metadata": {"sha256": checksum(archive)}})
    if kind == "daily":
        pages = s3.get_paginator("list_objects_v2").paginate(
            Bucket=bucket, Prefix=PREFIX + "daily/")
        keys = sorted(item["Key"] for page in pages for item in page.get("Contents", [])
                      if DAILY.fullmatch(item["Key"]))
        for old in keys[:-7]:
            s3.delete_object(Bucket=bucket, Key=old)
    return key


def restore(s3, key):
    if not (DAILY.fullmatch(key) or UPGRADE.fullmatch(key)):
        raise ValueError("Неверный ключ")
    bucket = os.environ["BACKUP_BUCKET"]
    project = "restore-" + uuid.uuid4().hex
    with tempfile.TemporaryFile() as archive:
        expected = s3.head_object(Bucket=bucket, Key=key)["Metadata"]["sha256"]
        s3.download_fileobj(bucket, key, archive)
        if checksum(archive) != expected:
            raise RuntimeError("Ошибка SHA-256")
        compose(project, "run", "--rm", "--no-deps", "-T", "--entrypoint", "sh",
                "worker", "-ec", 'test -z "$(ls -A /data)" && tar -C /data -xf -',
                stdin=archive)
    return project


if __name__ == "__main__":
    import boto3

    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["daily", "upgrade", "restore", "inspect"])
    parser.add_argument("key", nargs="?")
    args = parser.parse_args()
    if args.action == "inspect":
        for row in inspect(None):
            print(*row)
    else:
        s3 = boto3.client("s3")
        if args.action == "restore":
            print(restore(s3, args.key))
        else:
            print(save(s3, args.action, datetime.now(timezone.utc)))
