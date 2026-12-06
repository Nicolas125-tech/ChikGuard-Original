import sys
import importlib
if "cv2" in sys.modules and type(sys.modules["cv2"]).__name__ == "MagicMock":
    del sys.modules["cv2"]
import cv2
import pytest
from flask import Flask
from unittest.mock import MagicMock, patch
import sys
import os
import asyncio

# Ensure modules can be imported
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Setup environment variables needed by app modules
os.environ["SUPABASE_JWT_SECRET"] = "dummy_secret_dummy_secret_dummy_secret_for_testing_32b"

# Mock external dependencies
sys.modules["cv2"] = MagicMock()
sys.modules["aiortc"] = MagicMock()
sys.modules["aiortc.contrib.media"] = MagicMock()
sys.modules["av"] = MagicMock()

# Auth bypass used ONLY by the routes tests in this module. It is installed
# by the ``app`` fixture below (which imports/reloads the routes module so
# the blueprint binds it) and removed again on teardown. Installing it at
# module import time leaked into every other test module collected in the
# same pytest session (e.g. sync_api bound the dummy instead of the real
# ``require_auth``, so its unauthorized tests got 200/500 instead of 401).
import src.security.auth
def dummy_require_auth(*args, **kwargs):
    def decorator(f):
        import functools
        @functools.wraps(f)
        def decorated(*args, **kwargs):
            return f(*args, **kwargs)
        return decorated
    return decorator

@pytest.fixture
def deps():
    return {
        "get_global_frame": MagicMock(return_value="mock_frame"),
        "stream_frame_interval_sec": 0.1,
        "stream_jpeg_quality": 80,
    }

@pytest.fixture
def app(deps):
    """Flask app with auth bypassed, scoped to the routes tests only.

    Installs ``dummy_require_auth`` and (re)loads the routes module so the
    blueprint binds the dummy, then restores the real ``require_auth`` on
    teardown. ``sync_api`` is reloaded after the restore if it was imported
    while the dummy was active, so it binds the real auth again.
    """
    import src.security.auth as auth_module

    original_require_auth = auth_module.require_auth
    auth_module.require_auth = dummy_require_auth
    routes_module = None
    try:
        if "src.presentation.api.routes" in sys.modules:
            routes_module = sys.modules["src.presentation.api.routes"]
            if routes_module.require_auth is not dummy_require_auth:
                importlib.reload(routes_module)
        else:
            import src.presentation.api.routes as routes_module

        flask_app = Flask(__name__)
        flask_app.register_blueprint(routes_module.create_api_blueprint(deps))
        yield flask_app
    finally:
        auth_module.require_auth = original_require_auth
        # Rebind the routes module to the real require_auth so blueprint
        # creations outside this fixture are authenticated again.
        if routes_module is not None:
            routes_module.require_auth = original_require_auth
        # If sync_api was imported while the dummy was active, reload it
        # now so it binds the restored (real) require_auth.
        sync_module = sys.modules.get("src.presentation.api.sync_api")
        if sync_module is not None and getattr(sync_module, "require_auth", None) is dummy_require_auth:
            importlib.reload(sync_module)

@pytest.fixture
def client(app):
    return app.test_client()

def test_blueprint_initialization(app):
    """Test that the blueprint initializes and registers the correct routes."""
    rules = [rule.rule for rule in app.url_map.iter_rules()]
    assert "/api/video" in rules
    assert "/api/webrtc/offer" in rules
    assert "/api/webrtc/pcs" in rules

def test_webrtc_pcs_route(client):
    """Test the /api/webrtc/pcs route."""
    response = client.get("/api/webrtc/pcs")
    assert response.status_code == 200
    assert "count" in response.json

def test_webrtc_offer_route_missing_params(client):
    """Test the /api/webrtc/offer route with missing parameters."""
    response = client.post("/api/webrtc/offer", json={})
    assert response.status_code == 400
    assert response.json == {"error": "Missing sdp or type in request body"}

    response = client.post("/api/webrtc/offer", json={"sdp": "something"})
    assert response.status_code == 400

    response = client.post("/api/webrtc/offer", json={"type": "offer"})
    assert response.status_code == 400

@patch('src.presentation.api.fastapi_webrtc.asyncio.run_coroutine_threadsafe')
def test_webrtc_offer_route_success(mock_run_coroutine_threadsafe, client):
    """Test the /api/webrtc/offer route with successful connection."""
    # Mock the future returned by run_coroutine_threadsafe
    mock_future = MagicMock()
    mock_answer = MagicMock()
    mock_answer.sdp = "mock_sdp_answer"
    mock_answer.type = "answer"
    mock_future.result.return_value = mock_answer

    # Track submitted coroutines so we can clean them up to avoid warnings
    submitted_coros = []

    def side_effect(coro, loop):
        submitted_coros.append(coro)
        return mock_future

    mock_run_coroutine_threadsafe.side_effect = side_effect

    response = client.post("/api/webrtc/offer", json={"sdp": "mock_sdp_offer", "type": "offer"})
    assert response.status_code == 200
    assert response.json == {"sdp": "mock_sdp_answer", "type": "answer"}

    # Clean up the unawaited coroutine to avoid RuntimeWarning
    for coro in submitted_coros:
        coro.close()

@patch('src.presentation.api.fastapi_webrtc.asyncio.run_coroutine_threadsafe')
def test_webrtc_offer_route_exception(mock_run_coroutine_threadsafe, client):
    """Test the /api/webrtc/offer route with internal exception."""
    # Mock the future to raise an exception
    mock_future = MagicMock()
    mock_future.result.side_effect = Exception("Test exception")

    # Track submitted coroutines so we can clean them up to avoid warnings
    submitted_coros = []

    def side_effect(coro, loop):
        submitted_coros.append(coro)
        return mock_future

    mock_run_coroutine_threadsafe.side_effect = side_effect

    response = client.post("/api/webrtc/offer", json={"sdp": "mock_sdp_offer", "type": "offer"})
    assert response.status_code == 500
    assert response.json == {"error": "Ocorreu um erro interno ao processar a oferta WebRTC"}

    # Clean up the unawaited coroutine to avoid RuntimeWarning
    for coro in submitted_coros:
        coro.close()
