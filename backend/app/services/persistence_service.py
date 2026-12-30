
import json
import sqlite3
import uuid

from datetime import datetime, timezone
from pathlib import Path

from app.core.config import settings


class PersistenceService:
    """Persist AION investigations and their reports in SQLite."""

    def __init__(self, database_url: str | None = None):
        self.database_url = database_url or settings.DATABASE_URL
        self.database_path = self._resolve_database_path()
        self.database_path.parent.mkdir(
            parents=True,
            exist_ok=True,
        )
        self.initialize_database()

    def _resolve_database_path(self) -> Path:
        prefix = "sqlite:///"

        if not self.database_url.startswith(prefix):
            raise ValueError(
                "AION persistence currently supports SQLite URLs only."
            )

        path = self.database_url[len(prefix):]

        if not path:
            raise ValueError("SQLite database path cannot be empty.")

        return Path(path).resolve()

    def _connect(self):
        connection = sqlite3.connect(
            self.database_path,
            timeout=30,
        )
        connection.row_factory = sqlite3.Row
        return connection

    def initialize_database(self):
        with self._connect() as connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS investigations (
                    id TEXT PRIMARY KEY,
                    query TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    graph_json TEXT NOT NULL,
                    report_json TEXT
                )
                """
            )

            connection.execute(
                """
                CREATE INDEX IF NOT EXISTS
                idx_investigations_created_at
                ON investigations(created_at DESC)
                """
            )

    def save_investigation(self, graph: dict) -> str:
        investigation_id = str(uuid.uuid4())

        created_at = datetime.now(
            timezone.utc
        ).isoformat()

        graph_json = json.dumps(
            graph,
            ensure_ascii=False,
        )

        with self._connect() as connection:
            connection.execute(
                """
                INSERT INTO investigations (
                    id,
                    query,
                    created_at,
                    graph_json
                )
                VALUES (?, ?, ?, ?)
                """,
                (
                    investigation_id,
                    graph["query"],
                    created_at,
                    graph_json,
                ),
            )

        return investigation_id

    def list_investigations(self) -> list[dict]:
        with self._connect() as connection:
            rows = connection.execute(
                """
                SELECT id, query, created_at,
                       json_extract(graph_json, '$.total_nodes')
                           AS total_nodes,
                       json_extract(graph_json, '$.total_edges')
                           AS total_edges,
                       report_json IS NOT NULL AS has_report
                FROM investigations
                ORDER BY created_at DESC
                """
            ).fetchall()

        return [dict(row) for row in rows]

    def get_investigation(self, investigation_id: str) -> dict | None:
        with self._connect() as connection:
            row = connection.execute(
                """
                SELECT id, query, created_at,
                       graph_json, report_json
                FROM investigations
                WHERE id = ?
                """,
                (investigation_id,),
            ).fetchone()

        if row is None:
            return None

        return {
            "id": row["id"],
            "query": row["query"],
            "created_at": row["created_at"],
            "graph": json.loads(row["graph_json"]),
            "report": (
                json.loads(row["report_json"])
                if row["report_json"]
                else None
            ),
        }

    def save_report(
        self,
        investigation_id: str,
        report: dict,
    ) -> bool:
        with self._connect() as connection:
            cursor = connection.execute(
                """
                UPDATE investigations
                SET report_json = ?
                WHERE id = ?
                """,
                (
                    json.dumps(report, ensure_ascii=False),
                    investigation_id,
                ),
            )

        return cursor.rowcount > 0

    def delete_investigation(self, investigation_id: str) -> bool:
        with self._connect() as connection:
            cursor = connection.execute(
                """
                DELETE FROM investigations
                WHERE id = ?
                """,
                (investigation_id,),
            )

        return cursor.rowcount > 0
