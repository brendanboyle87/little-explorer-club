from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def pytest_addoption(parser):
    parser.addoption("--browser", action="store_true", help="Also run Chromium/WebKit integration tests")


def pytest_collection_modifyitems(config, items):
    if config.getoption("--browser"):
        return
    import pytest
    for item in items:
        if "browser" in item.keywords:
            item.add_marker(pytest.mark.skip(reason="Use --browser to run device integration tests"))
