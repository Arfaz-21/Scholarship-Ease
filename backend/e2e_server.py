"""Disposable loopback API for browser tests."""
import os
from tempfile import TemporaryDirectory

import uvicorn

if __name__ == "__main__":
    with TemporaryDirectory() as directory:
        os.environ.update(SCHOLAR_HOME=directory, SCHOLAR_LOCAL="1")
        os.environ.pop("SCHOLAR_KEY", None)
        uvicorn.run("main:app", host="127.0.0.1", port=18080, access_log=False)
