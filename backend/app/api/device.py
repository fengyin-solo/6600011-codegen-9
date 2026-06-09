import time
from fastapi import APIRouter

router = APIRouter(prefix="/device", tags=["device"])

MOCK_DEVICES = [
    {
        "id": "dev_eeg_01",
        "name": "NeuroScan Pro X1",
        "model": "NSP-X1",
        "status": "online",
        "battery": 87,
        "signalStrength": 92,
        "firmware": "v3.2.1",
        "channels": ["Fp1", "Fp2", "F3", "F4", "C3", "C4", "P3", "P4", "O1", "O2"],
        "lastSeen": int(time.time() * 1000),
    },
    {
        "id": "dev_eeg_02",
        "name": "BrainWave Lite M2",
        "model": "BWL-M2",
        "status": "offline",
        "battery": 34,
        "signalStrength": 0,
        "firmware": "v2.8.0",
        "channels": ["Fp1", "Fp2", "F3", "F4"],
        "lastSeen": int(time.time() * 1000) - 3600000,
    },
    {
        "id": "dev_eeg_03",
        "name": "CortexLink S5",
        "model": "CL-S5",
        "status": "offline",
        "battery": 62,
        "signalStrength": 0,
        "firmware": "v4.1.0",
        "channels": ["Fp1", "Fp2", "F3", "F4", "C3", "C4", "P3", "P4"],
        "lastSeen": int(time.time() * 1000) - 7200000,
    },
    {
        "id": "dev_error",
        "name": "Faulty Device T0",
        "model": "FD-T0",
        "status": "error",
        "battery": 5,
        "signalStrength": 12,
        "firmware": "v1.0.3",
        "channels": ["Fp1", "Fp2"],
        "lastSeen": int(time.time() * 1000) - 86400000,
    },
]

connected_devices: set = {"dev_eeg_01"}


def _device_with_status(device: dict) -> dict:
    d = dict(device)
    d["status"] = "online" if d["id"] in connected_devices else d.get("status", "offline")
    return d


@router.get("/list")
async def list_devices():
    return {"devices": [_device_with_status(d) for d in MOCK_DEVICES]}


@router.post("/connect/{device_id}")
async def connect_device(device_id: str):
    for d in MOCK_DEVICES:
        if d["id"] == device_id:
            connected_devices.add(device_id)
            return {"success": True, "deviceId": device_id, "message": "设备连接成功"}
    return {"success": False, "message": "设备未找到"}


@router.post("/disconnect/{device_id}")
async def disconnect_device(device_id: str):
    connected_devices.discard(device_id)
    return {"success": True, "deviceId": device_id, "message": "设备已断开"}


@router.get("/status/{device_id}")
async def device_status(device_id: str):
    for d in MOCK_DEVICES:
        if d["id"] == device_id:
            return _device_with_status(d)
    return {"error": "设备未找到"}
