"""
Atomic JSON storage for decisions
"""

import json
import os
import tempfile
from typing import Dict, Any, Optional, List
from datetime import datetime
from .config import config


class DecisionStorage:
    """Atomic JSON file storage for decisions"""
    
    def __init__(self, store_file: str = None):
        self.store_file = store_file or config.STORE_FILE
        self._ensure_directory()
        self._ensure_file()
    
    def _ensure_directory(self):
        """Ensure the storage directory exists"""
        directory = os.path.dirname(self.store_file)
        if directory and not os.path.exists(directory):
            os.makedirs(directory, exist_ok=True)
    
    def _ensure_file(self):
        """Ensure the storage file exists with empty structure"""
        if not os.path.exists(self.store_file):
            self._write_data({"decisions": {}, "metadata": {"created_at": datetime.now().isoformat()}})
    
    def _read_data(self) -> Dict[str, Any]:
        """Read data from storage file"""
        try:
            with open(self.store_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        except (FileNotFoundError, json.JSONDecodeError):
            return {"decisions": {}, "metadata": {"created_at": datetime.now().isoformat()}}
    
    def _write_data(self, data: Dict[str, Any]):
        """Atomically write data to storage file"""
        # Write to temporary file first
        temp_file = f"{self.store_file}.tmp"
        try:
            with open(temp_file, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False, default=str)
            
            # Atomic rename
            if os.name == 'nt':  # Windows
                if os.path.exists(self.store_file):
                    os.remove(self.store_file)
            os.rename(temp_file, self.store_file)
            
        except Exception as e:
            # Clean up temp file on error
            if os.path.exists(temp_file):
                os.remove(temp_file)
            raise e
    
    def save_decision(self, decision_dict: Dict[str, Any]) -> str:
        """
        Save a decision to storage
        
        Args:
            decision_dict: Decision data to save
            
        Returns:
            Decision ID
        """
        data = self._read_data()
        decision_id = decision_dict["id"]
        
        # Store by ID
        data["decisions"][decision_id] = decision_dict
        
        # Also store by idempotency key if present
        if decision_dict.get("idempotency_key"):
            idempotency_key = decision_dict["idempotency_key"]
            if "idempotency_index" not in data:
                data["idempotency_index"] = {}
            data["idempotency_index"][idempotency_key] = decision_id
        
        # Update metadata
        data["metadata"]["last_updated"] = datetime.now().isoformat()
        data["metadata"]["total_decisions"] = len(data["decisions"])
        
        self._write_data(data)
        return decision_id
    
    def get_by_idempotency(self, key: str) -> Optional[Dict[str, Any]]:
        """
        Get decision by idempotency key
        
        Args:
            key: Idempotency key
            
        Returns:
            Decision dict or None if not found
        """
        data = self._read_data()
        
        # Check idempotency index
        if "idempotency_index" in data and key in data["idempotency_index"]:
            decision_id = data["idempotency_index"][key]
            return data["decisions"].get(decision_id)
        
        return None
    
    def get_by_id(self, decision_id: str) -> Optional[Dict[str, Any]]:
        """
        Get decision by ID
        
        Args:
            decision_id: Decision ID
            
        Returns:
            Decision dict or None if not found
        """
        data = self._read_data()
        return data["decisions"].get(decision_id)
    
    def get_all(self) -> List[Dict[str, Any]]:
        """
        Get all decisions
        
        Returns:
            List of all decision dicts
        """
        data = self._read_data()
        return list(data["decisions"].values())
    
    def get_stats(self) -> Dict[str, Any]:
        """
        Get storage statistics
        
        Returns:
            Storage stats dict
        """
        data = self._read_data()
        decisions = data["decisions"]
        
        # Count by source
        source_counts = {}
        action_counts = {}
        
        for decision in decisions.values():
            source = decision.get("source", "unknown")
            action = decision.get("action", "unknown")
            
            source_counts[source] = source_counts.get(source, 0) + 1
            action_counts[action] = action_counts.get(action, 0) + 1
        
        return {
            "total_decisions": len(decisions),
            "source_counts": source_counts,
            "action_counts": action_counts,
            "metadata": data.get("metadata", {})
        }
    
    def clear_all(self):
        """
        Clear all stored decisions
        
        Returns:
            None
        """
        self._write_data({"decisions": {}, "metadata": {"created_at": datetime.now().isoformat()}})


# Global storage instance
storage = DecisionStorage()
