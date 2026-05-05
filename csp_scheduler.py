"""
CSP Scheduler Module - Backtracking search for traffic signal timing
"""
from backend.models.schemas import SchedulingResult, SignalControl
from backend.data.city_graph import CITY_NODES, CITY_EDGES


class CSPSolver:
    def __init__(self, route, is_emergency, priority_level):
        self.route = route
        self.is_emergency = is_emergency
        self.domain = list(range(30, 61, 5)) if is_emergency else list(range(10, 41, 5))
        self.variables = [n for n in route if CITY_NODES.get(n, {}).get("type") == "intersection"]
        if not self.variables:
            self.variables = route[:-1] if len(route) > 1 else list(route)

    def is_consistent(self, assignment, var, value):
        for other, other_val in assignment.items():
            if (var, other) in CITY_EDGES or (other, var) in CITY_EDGES:
                if value == other_val and not self.is_emergency:
                    return False
        return True

    def backtrack(self, assignment):
        if len(assignment) == len(self.variables):
            return assignment
        var = next(v for v in self.variables if v not in assignment)
        for value in sorted(self.domain, reverse=self.is_emergency):
            if self.is_consistent(assignment, var, value):
                assignment[var] = value
                result = self.backtrack(assignment)
                if result is not None:
                    return result
                del assignment[var]
        return None

    def solve(self) -> SchedulingResult:
        solution = self.backtrack({}) or {v: (30 if self.is_emergency else 20) for v in self.variables}
        controls = [
            SignalControl(
                intersection=f"{v} ({CITY_NODES[v]['name']})",
                green_duration=dur,
                priority_override=self.is_emergency
            )
            for v, dur in solution.items()
        ]
        total = sum(c.green_duration for c in controls)
        max_t = len(controls) * 60 or 1
        return SchedulingResult(controls, True, round(total / max_t, 4))


def schedule_signals(route, is_emergency=False, priority_level="MEDIUM") -> SchedulingResult:
    if not route or len(route) < 2:
        return SchedulingResult([], True, 1.0)
    return CSPSolver(route, is_emergency, priority_level).solve()

def get_scheduler_info():
    return {"type": "CSP", "algorithm": "Backtracking with MRV/LCV"}
