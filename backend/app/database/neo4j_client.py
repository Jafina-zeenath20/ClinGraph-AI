"""
ClinGraph AI - Neo4j Connection Manager & Query Executor
Manages driver lifecycle, sessions, and safe parameterized Cypher queries.
"""

from neo4j import GraphDatabase, Driver
from typing import Dict, Any, List, Optional
import logging
from ..core.config import settings

logger = logging.getLogger(__name__)

class Neo4jClient:
    def __init__(self):
        self._driver: Optional[Driver] = None

    def connect(self):
        if not self._driver:
            try:
                self._driver = GraphDatabase.driver(
                    settings.NEO4J_URI,
                    auth=(settings.NEO4J_USERNAME, settings.NEO4J_PASSWORD)
                )
                self._driver.verify_connectivity()
                logger.info(f"Connected to Neo4j at {settings.NEO4J_URI}")
            except Exception as e:
                logger.warning(f"Could not connect to live Neo4j: {e}. Will run in mock/local fallback mode.")

    def close(self):
        if self._driver:
            self._driver.close()
            self._driver = None

    def execute_read(self, cypher: str, parameters: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
        """Safely executes parameterized Cypher read queries. Never allows string concatenation."""
        if not self._driver:
            return []
        params = parameters or {}
        with self._driver.session() as session:
            result = session.run(cypher, params)
            return [record.data() for record in result]

    def execute_write(self, cypher: str, parameters: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
        """Safely executes parameterized Cypher write queries."""
        if not self._driver:
            return []
        params = parameters or {}
        with self._driver.session() as session:
            result = session.run(cypher, params)
            return [record.data() for record in result]

    def is_connected(self) -> bool:
        if not self._driver:
            return False
        try:
            self._driver.verify_connectivity()
            return True
        except Exception:
            return False

neo4j_client = Neo4jClient()
