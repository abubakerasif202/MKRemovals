"""Read the latest MRK final Search Console date using the installed exporter."""

import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

SITE = "https://mrkremovalsadelaide.com.au/"


def main() -> None:
    exporter = Path(sys.argv[1]).resolve(strict=True)
    sys.path.insert(0, str(exporter))
    from gsc_export import authenticate, query_rows

    service = authenticate(
        exporter / "client_secret.json",
        Path.home() / ".gsc-exporter" / "token.json",
    )
    today = datetime.now(ZoneInfo("America/Los_Angeles")).date()
    start = today - timedelta(days=14)
    response = service.searchanalytics().query(
        siteUrl=SITE,
        body={
            "type": "web",
            "startDate": start.isoformat(),
            "endDate": today.isoformat(),
            "dimensions": ["date"],
            "dataState": "all",
        },
    ).execute(num_retries=4)
    first_incomplete = response.get("metadata", {}).get("firstIncompleteDate")
    if first_incomplete:
        print(date.fromisoformat(first_incomplete) - timedelta(days=1))
        return
    rows = query_rows(service, SITE, start.isoformat(), today.isoformat(), ["date"])
    if not rows:
        raise ValueError("No final daily rows in the last 14 Pacific days")
    # Missing rows can mean no traffic: latest date with observed final data.
    print(max(row["keys"][0] for row in rows))


if __name__ == "__main__":
    main()
