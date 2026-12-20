#!/usr/bin/env python3
"""
ClinGraph AI - Manual Google Sheets Synchronization Script
Runs manual synchronization of synthetic clinical records into Neo4j graph.
"""

import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent))

from backend.app.core.config import settings
from backend.app.database.neo4j_client import neo4j_client
from backend.app.integrations.google_sheets.sheet_client import google_sheets_service

def main():
    print(f"Connecting to Neo4j at {settings.NEO4J_URI}...")
    neo4j_client.connect()
    print("Initiating Google Sheets synchronization...")
    res = google_sheets_service.sync_spreadsheet()
    print("Sync Result:", res)
    neo4j_client.close()

if __name__ == "__main__":
    main()
