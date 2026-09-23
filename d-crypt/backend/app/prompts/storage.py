"""Prompt session storage module for holding prompts in-memory."""
import time
from typing import Dict, Any, Optional

class PromptSessionStore:
    def __init__(self, ttl_seconds: int = 3600):
        self._store: Dict[str, Dict[str, Any]] = {}
        self.ttl = ttl_seconds

    def save_prompt(self, prompt_id: str, original_prompt: str, findings: Optional[list] = None) -> None:
        self._store[prompt_id] = {
            "original_prompt": original_prompt,
            "findings": findings or [],
            "created_at": time.time()
        }
        self._cleanup()

    def get_prompt(self, prompt_id: str) -> Optional[Dict[str, Any]]:
        self._cleanup()
        return self._store.get(prompt_id)

    def _cleanup(self) -> None:
        now = time.time()
        expired = [pid for pid, data in self._store.items() if now - data.get("created_at", 0) > self.ttl]
        for pid in expired:
            self._store.pop(pid, None)

prompt_session_store = PromptSessionStore()
