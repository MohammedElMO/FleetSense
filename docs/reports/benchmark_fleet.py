"""Run with the FleetSense ml-api image and release/models mounted as FLEETSENSE_SNAPSHOT."""
import json
import numpy as np
from fleetsense_api.routers.optimizer import catalog, solve
import fleetsense_ml.tasks.optimizer.solve as engine

samples = []
original = engine.paths

def capture(*args):
    result = original(*args)
    samples.append(result[0][:, 0].copy())
    return result

engine.paths = capture
rows = []
for subset in (False, True):
    cars = [v for v in catalog()["Casablanca"] if v.matched or not subset]
    prices = np.array([v.price for v in cars])
    bids = {v.name: dict(price=v.price, rate=v.rate, loss=v.loss, available=3) for v in cars}
    assert len(bids) == len(cars)
    for budget in [500000, 1000000, 2000000, 5000000]:
        choices = {}
        for risk in [0, 25]:
            samples.clear()
            result = solve(engine.FleetRequest(city="Casablanca", maximum=7, roi=15, days=240,
                fixed=11000, maintenance=4000, variable=0, unexpected=6000, caution=risk,
                bids=bids, budget=budget))
            units = {a.name:a.units for a in result.allocations}
            choices["MILP"+str(risk)] = np.array([units.get(c.name,0) for c in cars])
        matrix = np.array(samples)
        assert matrix.shape == (len(cars),10000)
        means = matrix.mean(axis=1)
        for name,key in [("price",prices),("roi",-means/prices),("profit",-means)]:
            x = np.zeros(len(cars),dtype=int)
            for i in np.argsort(key,kind="stable"):
                for _ in range(3):
                    y = x.copy()
                    y[i] += 1
                    if y.sum()<=7 and prices@y<=budget and means@y>=0.15*(prices@y) and means[i]>0:
                        x=y
            choices[name] = x
        for name,x in choices.items():
            values = (matrix*x[:,None]).sum(axis=0)
            spent = int(prices@x)
            assert spent<=budget and x.sum()<=7 and max(x)<=3 and values.mean()+1e-6>=0.15*spent
            rows.append(dict(candidates=len(cars),budget=budget,strategy=name,spent=spent,
                profit=round(values.mean()),tail=round(np.sort(values)[:500].mean()),
                loss_pct=round(100*(values<0).mean(),2),roi=round(100*values.mean()/spent,2) if spent else None,
                fleet={v.name:int(n) for v,n in zip(cars,x) if n},
                matched_units=sum(int(n) for v,n in zip(cars,x) if v.matched)))
stress = []
for days, floor in [(240,0.10),(180,0),(180,0.10)]:
    bids = {v.name:dict(price=v.price,rate=v.rate,loss=max(v.loss,round(v.price*floor)),available=3)
            for v in catalog()["Casablanca"]}
    samples.clear()
    result = solve(engine.FleetRequest(city="Casablanca", maximum=7, roi=15, days=days,
        fixed=11000, maintenance=4000, variable=0, unexpected=6000, caution=25,
        bids=bids, budget=1000000))
    stress.append(dict(days=days,floor=floor,profit=round(result.expected),spent=result.invested,
        fleet={a.name:a.units for a in result.allocations}))
print(json.dumps({"comparisons":rows,"sensitivity":stress},indent=2))
