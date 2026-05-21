import torch
import torch.nn as nn
import numpy as np

class LSTM(nn.Module):
    def __init__(self):
        super().__init__()
        self.lstm = nn.LSTM(1, 64, batch_first=True)
        self.fc = nn.Linear(64, 1)

    def forward(self, x):
        out, _ = self.lstm(x)
        return self.fc(out[:, -1, :])

def forecast(df, target_col, steps=30):
    series = df[target_col].dropna().values.astype(float)
    if len(series) < 10:
        return None

    mn, mx = series.min(), series.max()
    if mx == mn:
        return None

    scaled = (series - mn) / (mx - mn)
    seq_len = min(10, len(scaled) - 1)

    X, y = [], []
    for i in range(len(scaled) - seq_len):
        X.append(scaled[i:i+seq_len])
        y.append(scaled[i+seq_len])

    X = torch.tensor(X, dtype=torch.float32).unsqueeze(-1)
    y = torch.tensor(y, dtype=torch.float32).unsqueeze(-1)

    model = LSTM()
    opt = torch.optim.Adam(model.parameters(), lr=0.01)
    loss_fn = nn.MSELoss()

    for _ in range(100):
        model.train()
        opt.zero_grad()
        loss = loss_fn(model(X), y)
        loss.backward()
        opt.step()

    model.eval()
    window = scaled[-seq_len:].tolist()
    preds = []

    with torch.no_grad():
        for _ in range(steps):
            inp = torch.tensor(window[-seq_len:], dtype=torch.float32).unsqueeze(0).unsqueeze(-1)
            p = model(inp).item()
            preds.append(p)
            window.append(p)

    return [round(float(p * (mx - mn) + mn), 2) for p in preds]