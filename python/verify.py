"""Verify email addresses with Pingovo. Needs Python 3.9 or newer, no packages to install.

Usage: python verify.py user@example.com another@example.com
Docs:  https://pingovo.com/docs/api-overview
"""
import json
import os
import sys
import urllib.error
import urllib.request

BASE_URL = os.environ.get("PINGOVO_BASE_URL", "https://api.pingovo.com/api/v1")


class PingovoError(Exception):
    def __init__(self, status, code, message, retry_after=None):
        super().__init__(message)
        self.status = status
        self.code = code
        self.retry_after = retry_after


def _post(path, body, timeout):
    api_key = os.environ.get("PINGOVO_API_KEY")
    if not api_key:
        raise RuntimeError("Set the PINGOVO_API_KEY environment variable")
    request = urllib.request.Request(
        BASE_URL + path,
        data=json.dumps(body).encode(),
        method="POST",
        headers={
            "X-API-Key": api_key,
            "Content-Type": "application/json",
            "User-Agent": "pingovo-api-examples",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        try:
            details = json.load(error)
        except ValueError:
            details = {}
        raise PingovoError(
            error.code,
            details.get("error"),
            details.get("message", f"HTTP {error.code}"),
            error.headers.get("Retry-After"),
        ) from None


def verify_email(email):
    """Verify one address. Costs 1 credit."""
    return _post("/verify", {"email": email}, timeout=10)["data"]


def verify_batch(emails):
    """Verify up to 50 addresses. Costs 1 credit per address."""
    if len(emails) > 50:
        raise ValueError("A batch can hold at most 50 emails")
    return _post("/verify/batch", {"emails": emails}, timeout=60)["data"]["results"]


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("Usage: python verify.py EMAIL [EMAIL ...]")
    for address in sys.argv[1:]:
        try:
            print(f"{address}: {verify_email(address)['status']}")
        except PingovoError as error:
            print(f"{address}: failed ({error.code or error.status}) {error}")
