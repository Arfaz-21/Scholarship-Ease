"""Create a new, catalogue-only operator from a trusted terminal."""

import getpass
import hashlib
import secrets
import sqlite3
from pydantic import ValidationError
from scholar_api import Credentials, audit, database, digest, init, seal
import time


def main():
    init()
    try:
        c = Credentials(
            username=input("New operator username: "),
            password=getpass.getpass("New password (12-128 characters): "),
        )
    except ValidationError:
        raise SystemExit(
            "Use 3-48 letters, digits, dots, dashes or underscores and a 12-128 character password."
        ) from None
    if c.password != getpass.getpass("Repeat password: "):
        raise SystemExit("Passwords differ.")
    salt = secrets.token_bytes(16)
    key = hashlib.scrypt(
        c.password.encode(), salt=salt, n=2**15, r=8, p=3, maxmem=67108864
    )
    try:
        with database() as db:
            uid = db.execute(
                "INSERT INTO accounts(login,salt,digest,state,touched,admin) VALUES(?,?,?,?,?,1)",
                (digest(c.username.lower()), salt, key, seal({}), time.time()),
            ).lastrowid
            audit(db, uid, "created operator")
    except sqlite3.IntegrityError:
        raise SystemExit("Choose an unused username.") from None
    print("Catalogue operator created.")


if __name__ == "__main__":
    main()
