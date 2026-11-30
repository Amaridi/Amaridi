"""Builds an animated SVG of the last 31 days of contributions.

Runs in GitHub Actions with GITHUB_TOKEN; writes dist/activity-graph.svg.
Pass --sample to render with made-up numbers for a local preview.
"""
import datetime as dt
import json
import os
import sys
import urllib.request

DAYS = 31
W, H = 1000, 320
PAD_L, PAD_R, PAD_T, PAD_B = 56, 28, 70, 44

QUERY = """
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}"""


def fetch(login, token):
    req = urllib.request.Request(
        "https://api.github.com/graphql",
        data=json.dumps({"query": QUERY, "variables": {"login": login}}).encode(),
        headers={"Authorization": f"bearer {token}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    if "errors" in data:
        sys.exit(f"GraphQL error: {data['errors']}")
    weeks = data["data"]["user"]["contributionsCollection"]["contributionCalendar"]["weeks"]
    days = [d for w in weeks for d in w["contributionDays"]]
    return [(d["date"], d["contributionCount"]) for d in days][-DAYS:]


def sample():
    import random
    random.seed(4)
    today = dt.date.today()
    return [((today - dt.timedelta(days=DAYS - 1 - i)).isoformat(), max(0, int(random.gauss(9, 7)))) for i in range(DAYS)]


def nice_max(v):
    for step in (4, 8, 12, 20, 40, 60, 80, 100, 160, 200, 400):
        if v <= step:
            return step
    return v


def render(days, login):
    counts = [c for _, c in days]
    top = nice_max(max(counts + [1]))
    iw, ih = W - PAD_L - PAD_R, H - PAD_T - PAD_B
    xs = [PAD_L + i * iw / (len(days) - 1) for i in range(len(days))]
    ys = [PAD_T + ih - c / top * ih for c in counts]

    # smooth curve (Catmull-Rom to cubic Bézier), clamped to the plot area
    def path(pts):
        d = f"M{pts[0][0]:.1f},{pts[0][1]:.1f}"
        for i in range(len(pts) - 1):
            p0 = pts[max(i - 1, 0)]; p1 = pts[i]; p2 = pts[i + 1]; p3 = pts[min(i + 2, len(pts) - 1)]
            c1 = (p1[0] + (p2[0] - p0[0]) / 6, min(PAD_T + ih, p1[1] + (p2[1] - p0[1]) / 6))
            c2 = (p2[0] - (p3[0] - p1[0]) / 6, min(PAD_T + ih, p2[1] - (p3[1] - p1[1]) / 6))
            d += f" C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}"
        return d

    pts = list(zip(xs, ys))
    line = path(pts)
    area = line + f" L{xs[-1]:.1f},{PAD_T + ih} L{xs[0]:.1f},{PAD_T + ih} Z"

    grid = ""
    for k in range(5):
        v = top * k / 4
        y = PAD_T + ih - ih * k / 4
        grid += f'<line x1="{PAD_L}" x2="{W - PAD_R}" y1="{y:.1f}" y2="{y:.1f}" class="grid"/>'
        grid += f'<text x="{PAD_L - 12}" y="{y + 4:.1f}" text-anchor="end" class="ax">{int(v)}</text>'
    xlab = ""
    for i, (date, _) in enumerate(days):
        if i % 5 == 0 or i == len(days) - 1:
            anchor = "start" if i == 0 else "end" if i == len(days) - 1 else "middle"
            xlab += f'<text x="{xs[i]:.1f}" y="{H - 16}" text-anchor="{anchor}" class="ax">{date[8:]}/{date[5:7]}</text>'

    dots = ""
    for i, (x, y) in enumerate(pts):
        delay = 0.4 + 1.8 * i / (len(pts) - 1)
        dots += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.6" class="dot" style="animation-delay:{delay:.2f}s"><title>{days[i][0]} : {counts[i]}</title></circle>'

    peak = max(range(len(counts)), key=counts.__getitem__)
    total = sum(counts)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-label="{login}: {total} contributions over the last {DAYS} days">
<defs>
<linearGradient id="stroke" x1="0" x2="1"><stop offset="0" stop-color="#00f5d4"/><stop offset=".5" stop-color="#7b2ff7"/><stop offset="1" stop-color="#f72585"/></linearGradient>
<linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b2ff7" stop-opacity=".45"/><stop offset="1" stop-color="#7b2ff7" stop-opacity="0"/></linearGradient>
<clipPath id="reveal"><rect x="0" y="0" width="{W}" height="{H}" class="wipe"/></clipPath>
</defs>
<style>
.bg{{fill:#0d1117}}
.t{{font:700 20px 'Segoe UI',Ubuntu,sans-serif;fill:#00f5d4}}
.s{{font:400 13px 'Segoe UI',Ubuntu,sans-serif;fill:#8b949e}}
.ax{{font:400 11px 'Segoe UI',Ubuntu,monospace;fill:#6e7681}}
.grid{{stroke:#21262d;stroke-width:1}}
.line{{fill:none;stroke:url(#stroke);stroke-width:3;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;animation:draw 2.4s ease-out .3s forwards}}
.area{{fill:url(#fill)}}
.wipe{{transform:scaleX(0);animation:wipe 2.4s ease-out .3s forwards}}
.dot{{fill:#0d1117;stroke:#f72585;stroke-width:2;opacity:0;transform-box:fill-box;transform-origin:center;animation:pop .45s ease-out forwards}}
.peak{{fill:#f72585;opacity:0;animation:fade .6s ease-out 2.6s forwards}}
.pulse{{fill:none;stroke:#f72585;stroke-width:2;transform-box:fill-box;transform-origin:center;opacity:0;animation:pulse 2s ease-out 2.8s infinite}}
@keyframes draw{{to{{stroke-dashoffset:0}}}}
@keyframes wipe{{to{{transform:scaleX(1)}}}}
@keyframes pop{{0%{{opacity:0;transform:scale(0)}}70%{{opacity:1;transform:scale(1.5)}}100%{{opacity:1;transform:scale(1)}}}}
@keyframes fade{{to{{opacity:1}}}}
@keyframes pulse{{0%{{opacity:.9;transform:scale(1)}}100%{{opacity:0;transform:scale(3.2)}}}}
</style>
<rect class="bg" width="{W}" height="{H}" rx="12"/>
<text x="{PAD_L}" y="34" class="t">Contribution activity</text>
<text x="{PAD_L}" y="54" class="s">{total} contributions over the last {DAYS} days · peak {counts[peak]} on {days[peak][0]}</text>
{grid}{xlab}
<path d="{area}" class="area" clip-path="url(#reveal)"/>
<path d="{line}" class="line" pathLength="1"/>
{dots}
<circle cx="{xs[peak]:.1f}" cy="{ys[peak]:.1f}" r="5" class="peak"/>
<circle cx="{xs[peak]:.1f}" cy="{ys[peak]:.1f}" r="5" class="pulse"/>
</svg>'''


if __name__ == "__main__":
    login = os.environ.get("GH_LOGIN", "Amaridi")
    days = sample() if "--sample" in sys.argv else fetch(login, os.environ["GITHUB_TOKEN"])
    out = os.environ.get("OUT", "dist/activity-graph.svg")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w") as f:
        f.write(render(days, login))
    print(f"wrote {out}: {sum(c for _, c in days)} contributions")
