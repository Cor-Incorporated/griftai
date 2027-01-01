"""トップの「出力の例」の元になる、架空のリポジトリ my-app を作る（人・メール・中身はすべて架空）。

使い方（版を上げたら作り直し、me.md.txt とトップの見本を合わせる）:
  grift --version
  python3 -I tests/fixtures/grift-me-sample/build_repo.py /tmp/my-app
  cd /tmp/my-app
  grift me --email hanako@example.com --yes --save-identity ../me-identity.toml --format both --out ../me
  grift verify ../me/me.json --repo . --identity ../me-identity.toml
  grift me --email hanako@example.com
  grift output --email hanako@example.com --yes --save
  grift output --email hanako@example.com --yes --format csv --save
../me/me.md と grift-projects.md・grift-projects.csv を各ファイル名に .txt を付けて写す。
対話端末では yes のあと、見出しから [4] の行までを me.tty.txt に写し、q で閉じる。
乱数の種と日付を固定しているので、同じ履歴になる。
"""

import datetime as dt
import os
import random
import subprocess
import sys
from pathlib import Path

repo = Path(sys.argv[1])
if repo.exists():
    sys.exit(f"{repo} already exists")
repo.mkdir(parents=True)


def git(*args: str, **env: str) -> None:
    subprocess.run(
        ["git", "-C", str(repo), "-c", "commit.gpgsign=false", *args],
        check=True,
        env={**os.environ, "GIT_CONFIG_GLOBAL": os.devnull, **env},
        stdout=subprocess.DEVNULL,
    )


git("init", "-b", "main")
random.seed(4)
months = [(2024, m) for m in range(1, 13)] + [(2025, m) for m in range(1, 12)]
hanako_days: list[dt.date] = []
for span, total in ((months[:11], 27), (months[11:], 31)):
    counts: dict[tuple[int, int], int] = {}
    for i in range(total):
        key = span[i % len(span)]
        counts[key] = counts.get(key, 0) + 1
    for (year, month), count in counts.items():
        days = [4, 8, 11] if (year, month) == (2024, 11) else [5, 12, 21]
        hanako_days += [dt.date(year, month, days[j]) for j in range(count)]
hanako_days.sort()
hanako_days[-1] = dt.date(2025, 11, 6)
if hanako_days[-2] >= hanako_days[-1]:
    hanako_days[-2] = dt.date(2025, 11, 5)

kinds = ["src"] * 28 + ["test"] * 23 + ["docs"] * 7
lines = [round(6 + 24 * i / 57) for i in range(58)]
files = [1] * 22 + [2] * 28 + [3] * 8
for values in (kinds, lines, files):
    random.shuffle(values)

hanako = ("Hanako Example", "hanako@example.com")
taro = ("Taro Example", "taro@example.com")
events = [(d, *hanako, k, n, f) for d, k, n, f in zip(hanako_days, kinds, lines, files)]
for i in range(23):
    day = dt.date(2024, 1, 9) + dt.timedelta(days=round(i * 673 / 22))
    events.append((day, *taro, "src", 12, 1))
events.sort(key=lambda event: event[0])

paths = {"src": "src/app/mod_%d.py", "test": "tests/test_mod_%d.py", "docs": "docs/page_%d.md"}
subjects = {"src": "feat: update service", "test": "test: add cases", "docs": "docs: update guide"}
for n, (day, name, email, kind, total, file_count) in enumerate(events):
    for j in range(file_count):
        path = repo / (paths[kind] % ((n + j) % 9))
        path.parent.mkdir(parents=True, exist_ok=True)
        added = total // file_count + (total % file_count if j == 0 else 0)
        with path.open("a") as handle:
            handle.writelines(f"v_{n}_{j}_{i} = {i}\n" for i in range(added))
    stamp = f"{day}T0{1 + n % 8}:00:00+00:00"
    git("add", "-A")
    git(
        "commit",
        "-m",
        subjects[kind],
        GIT_AUTHOR_NAME=name,
        GIT_AUTHOR_EMAIL=email,
        GIT_COMMITTER_NAME=name,
        GIT_COMMITTER_EMAIL=email,
        GIT_AUTHOR_DATE=stamp,
        GIT_COMMITTER_DATE=stamp,
    )

# 比較表の読み方を示すため、本人の空コミットと、その取り込みを1件ずつ含める。
example_author = {
    "GIT_AUTHOR_NAME": hanako[0],
    "GIT_AUTHOR_EMAIL": hanako[1],
    "GIT_COMMITTER_NAME": hanako[0],
    "GIT_COMMITTER_EMAIL": hanako[1],
    "GIT_AUTHOR_DATE": "2025-11-12T18:00:00+00:00",
    "GIT_COMMITTER_DATE": "2025-11-12T18:00:00+00:00",
}
git("checkout", "--quiet", "-b", "example")
git("commit", "--allow-empty", "-m", "ci: trigger checks", **example_author)
git("checkout", "--quiet", "main")
git("merge", "--no-ff", "example", "-m", "Merge example", **example_author)
