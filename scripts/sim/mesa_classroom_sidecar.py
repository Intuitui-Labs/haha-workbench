#!/usr/bin/env python3
"""
Real Mesa 3.5.5 Python sidecar implementing the OddVisaSpec classroom interaction dynamics
independently from TypeScript (`src/core/interactionDynamics.ts`).

Run via:
  uv run --with mesa==3.5.5 python3 ./scripts/sim/mesa_classroom_sidecar.py --spec <spec.json> --out <trace.json>

Fails loudly on invalid specs or missing parameters (zero silent defaults!).
"""
import argparse
import datetime
import json
import pathlib
import sys
import mesa


def clamp01(v: float) -> float:
    return max(0.0, min(1.0, float(v)))


def gini(values: list[float]) -> float:
    n = len(values)
    if n == 0:
        return 0.0
    s = sorted(values)
    total = sum(s)
    if total <= 0:
        return 0.0
    weighted = sum((i + 1) * v for i, v in enumerate(s))
    return clamp01((2.0 * weighted) / (n * total) - (n + 1.0) / n)


def quartile_mean(values: list[float], top: bool) -> float:
    if not values:
        return 0.0
    s = sorted(values)
    q = max(1, len(s) // 4)
    part = s[-q:] if top else s[:q]
    return sum(part) / len(part)


def compute_seat_weights(rows: int, cols: int, mode: str, step_index: int) -> list[float]:
    n = rows * cols
    center_col = (cols - 1) / 2.0
    raw: list[float] = []
    for idx in range(n):
        r = idx // cols
        c = idx % cols
        if mode == "broadcast":
            raw.append(1.0)
        elif mode == "front_zone":
            is_front = r == 0
            is_center = abs(c - center_col) <= 0.6
            if is_front and is_center:
                raw.append(6.0)
            elif is_front:
                raw.append(3.6)
            elif is_center and r <= max(1, rows // 2):
                raw.append(2.6)
            elif r == rows - 1:
                raw.append(0.28)
            else:
                raw.append(0.85)
        elif mode == "circulating_all":
            active_row = step_index % rows
            active_boost = 2.4 if r == active_row else 1.0
            local_wave = 1.5 if ((idx + step_index) % n) == 0 else 1.0
            raw.append(active_boost * local_wave)
        else:
            raise ValueError(f"Unsupported mode: {mode!r}")
    total = sum(raw) or 1.0
    return [w / total for w in raw]


class ParticipantAgent(mesa.Agent):
    def __init__(self, model: "ClassroomMesaModel", label: str, seat_index: int):
        super().__init__(model)
        self.label = label
        self.seat_index = seat_index
        self.cumulative_attention = 0.0
        self.last_session_attention = 0.0
        self.missed_streak_days = 0
        self.max_missed_streak_days = 0
        self.rapport_baseline = 0.5
        self.engagement = 0.55
        self.daily_missed = True


class ClassroomMesaModel(mesa.Model):
    def __init__(self, spec: dict):
        super().__init__(rng=int(spec["seed"]))
        if spec.get("onParseOrBoundsError") != "fail_loudly":
            raise ValueError("onParseOrBoundsError must be 'fail_loudly'")
        if not spec.get("nonClaims"):
            raise ValueError("nonClaims must be non-empty")

        sp = spec["spatialScale"]
        if sp.get("kind") != "grid":
            raise ValueError("Mesa sidecar requires spatialScale.kind == 'grid'")
        self.rows = int(sp["rows"])
        self.cols = int(sp["cols"])
        self.n = self.rows * self.cols

        p = spec["parameters"]
        required_keys = [
            "mode",
            "mobility",
            "sessionsPerDay",
            "daysPerWeek",
            "totalDays",
            "attentionBudgetPerSession",
            "missedThreshold",
            "rapportTauDays",
            "neighborContagion",
        ]
        for k in required_keys:
            if k not in p:
                raise ValueError(f"Missing required parameter: {k}")

        self.mode = str(p["mode"])
        self.mobility = str(p["mobility"])
        self.sessions_per_day = int(p["sessionsPerDay"])
        self.days_per_week = int(p["daysPerWeek"])
        self.total_days = int(p["totalDays"])
        self.budget = float(p["attentionBudgetPerSession"])
        self.missed_threshold = float(p["missedThreshold"])
        self.alpha_rapport = 1.0 / max(1.0, float(p["rapportTauDays"]))
        self.contagion = float(p["neighborContagion"])
        self.step_index = 0

        for idx in range(self.n):
            ParticipantAgent(self, label=f"p{idx + 1}", seat_index=idx)

    def _rotate(self, shift: int) -> None:
        for agent in self.agents:
            agent.seat_index = (agent.seat_index + shift + self.n) % self.n

    def run_all(self) -> tuple[list[dict], list[dict]]:
        daily_metrics: list[dict] = []
        hyper_events: list[dict] = []
        prev_total = 0.0
        rel_mult = 0.35 if self.mode == "broadcast" else 1.0

        for day in range(1, self.total_days + 1):
            if day > 1:
                if self.mobility == "day_rotate":
                    self._rotate(self.cols)
                elif self.mobility == "week_rotate" and (day - 1) % max(1, self.days_per_week) == 0:
                    self._rotate(self.cols)

            for agent in self.agents:
                agent.daily_missed = True

            last_front_share = 0.0
            for s_idx in range(1, self.sessions_per_day + 1):
                if s_idx > 1 and self.mobility == "sub_day_rotate":
                    self._rotate(1)
                weights = compute_seat_weights(self.rows, self.cols, self.mode, self.step_index)
                seat_eng = [0.5] * self.n
                for agent in self.agents:
                    seat_eng[agent.seat_index] = agent.engagement

                front_att = 0.0
                total_att = 0.0
                for agent in self.agents:
                    r = agent.seat_index // self.cols
                    c = agent.seat_index % self.cols
                    att = weights[agent.seat_index] * self.budget
                    agent.last_session_attention = att
                    agent.cumulative_attention += att
                    total_att += att
                    if r == 0:
                        front_att += att

                    eff = att * rel_mult
                    if eff >= self.missed_threshold:
                        agent.daily_missed = False

                    neigh = []
                    if c > 0:
                        neigh.append(seat_eng[agent.seat_index - 1])
                    if c < self.cols - 1:
                        neigh.append(seat_eng[agent.seat_index + 1])
                    neigh_mean = sum(neigh) / len(neigh) if neigh else agent.engagement
                    target_eng = clamp01(
                        0.22
                        + min(0.45, eff * 0.48)
                        + (agent.rapport_baseline - 0.5) * 0.42
                        + (neigh_mean - agent.engagement) * self.contagion
                    )
                    agent.engagement = clamp01(agent.engagement * 0.65 + target_eng * 0.35)

                last_front_share = front_att / total_att if total_att > 0 else 0.0
                self.step_index += 1

            missed_today = 0
            for agent in self.agents:
                if agent.daily_missed:
                    agent.missed_streak_days += 1
                    agent.max_missed_streak_days = max(agent.max_missed_streak_days, agent.missed_streak_days)
                    missed_today += 1
                else:
                    agent.missed_streak_days = 0
                sig = clamp01(0.28 - agent.missed_streak_days * 0.025) if agent.daily_missed else clamp01(0.58 + agent.engagement * 0.35)
                agent.rapport_baseline = clamp01(agent.rapport_baseline + self.alpha_rapport * (sig - agent.rapport_baseline))

            cum_all = [a.cumulative_attention for a in self.agents]
            cum_sum = sum(cum_all)
            day_used = (cum_sum - prev_total) / max(1, self.sessions_per_day)
            prev_total = cum_sum
            rapports = [a.rapport_baseline for a in self.agents]
            daily_metrics.append({
                "day": day,
                "meanAttentionBudgetUsed": day_used,
                "giniAttention": gini(cum_all),
                "frontZoneShare": last_front_share,
                "topQuartileRapport": quartile_mean(rapports, True),
                "bottomQuartileRapport": quartile_mean(rapports, False),
                "missedCount": missed_today,
            })

            recipients = [a.label for a in self.agents if a.last_session_attention * rel_mult >= self.missed_threshold]
            if recipients:
                hyper_events.append({
                    "tSec": day * 86400,
                    "sources": ["facilitator"],
                    "targets": recipients,
                    "weight": last_front_share,
                    "channel": self.mode,
                    "directed": True,
                    "origin": "simulated",
                    "eventKind": "ground_event",
                    "timeArrow": "simulated_future",
                    "observerId": f"sim:mesa@{mesa.__version__}",
                })

        return daily_metrics, hyper_events


def main() -> int:
    parser = argparse.ArgumentParser(description="Mesa 3.5.5 sidecar for OddVisaSpec classroom ABM.")
    parser.add_argument("--spec", required=True, help="Path to OddVisaSpec JSON file.")
    parser.add_argument("--out", required=True, help="Output path for SimulationTrace JSON.")
    args = parser.parse_args()

    spec = json.loads(pathlib.Path(args.spec).read_text(encoding="utf-8"))
    model = ClassroomMesaModel(spec)
    daily_metrics, hyper_events = model.run_all()

    expected_total = model.budget * model.sessions_per_day * model.total_days
    actual_total = sum(a.cumulative_attention for a in model.agents)
    last = daily_metrics[-1]
    trace = {
        "engineId": "mesa-python-sidecar",
        "engineVersion": mesa.__version__,
        "specId": spec["id"],
        "seed": int(spec["seed"]),
        "hyperEvents": hyper_events,
        "dailyMetrics": daily_metrics,
        "summary": {
            "budgetConservationError": abs(actual_total - expected_total),
            "finalGini": last["giniAttention"],
            "finalFrontZoneShare": last["frontZoneShare"],
            "finalRapportGap": last["topQuartileRapport"] - last["bottomQuartileRapport"],
            "maxMissedStreakDays": max((a.max_missed_streak_days for a in model.agents), default=0),
        },
        "warnings": [],
        "provenance": {
            "generatedAt": datetime.date.today().isoformat(),
            "runtime": f"python+mesa@{mesa.__version__}",
            "deterministic": True,
        },
    }

    out_path = pathlib.Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(trace, indent=2) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
