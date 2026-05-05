"""
ANN Priority Module - MLP from scratch using numpy
"""
import numpy as np
from backend.models.schemas import PriorityResult


class MLP:
    def __init__(self):
        np.random.seed(42)
        self.W1 = np.array([
            [0.5, 0.3, 0.2, 0.4],[0.6, 0.4, 0.3, 0.2],[0.4, 0.5, 0.4, 0.3],
            [0.3, 0.6, 0.5, 0.4],[0.7, 0.2, 0.3, 0.5],[0.5, 0.5, 0.4, 0.3],
            [0.4, 0.4, 0.6, 0.2],[0.6, 0.3, 0.5, 0.4]
        ])
        self.b1 = np.full(8, 0.1)
        self.W2 = np.array([
            [0.3,0.2,0.4,0.3,0.5,0.2,0.3,0.4],[0.4,0.3,0.3,0.4,0.3,0.4,0.2,0.3],
            [0.2,0.4,0.5,0.2,0.4,0.3,0.4,0.2],[0.5,0.3,0.2,0.5,0.2,0.5,0.3,0.4]
        ])
        self.b2 = np.full(4, 0.1)
        self.W3 = np.array([[0.5, 0.4, 0.3, 0.6]])
        self.b3 = np.array([0.1])

    def sigmoid(self, x):
        return 1 / (1 + np.exp(-np.clip(x, -500, 500)))

    def relu(self, x):
        return np.maximum(0, x)

    def forward(self, X):
        a1 = self.relu(np.dot(self.W1, X) + self.b1)
        a2 = self.relu(np.dot(self.W2, a1) + self.b2)
        output = self.sigmoid(np.dot(self.W3, a2) + self.b3)
        confidence = min(1.0, float(np.mean(np.abs(a2))) + 0.5)
        return float(output[0]), confidence


_mlp = MLP()


def predict_priority(normalized_features) -> PriorityResult:
    X = np.array(normalized_features)
    score, confidence = _mlp.forward(X)
    if score >= 0.8:   level = "CRITICAL"
    elif score >= 0.6: level = "HIGH"
    elif score >= 0.4: level = "MEDIUM"
    else:              level = "LOW"
    return PriorityResult(priority_score=round(score, 4), priority_level=level, confidence=round(confidence, 4))

def get_network_info():
    return {"architecture": "MLP", "layers": [4, 8, 4, 1]}
