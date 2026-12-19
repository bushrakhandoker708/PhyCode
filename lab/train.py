"""Train on simulated acceleration samples, never student identities."""
from sklearn.ensemble import RandomForestClassifier
import json, random, pathlib
rng=random.Random(21)
X=[]; y=[]
for label,(k,p) in enumerate([(1,2),(1,1),(1,0),(1,3),(-1,2),(.5,2),(2,2)]):
    for _ in range(180):
        gain=k*rng.uniform(.94,1.06)
        exponent=p+rng.uniform(-.05,.05)
        X.append([gain*r**(-exponent) for r in (1,1.5,2,3,4)])
        y.append(label)
model=RandomForestClassifier(n_estimators=21,max_depth=7,random_state=42).fit(X,y)
def export(t,i=0):
    if t.children_left[i]<0: return int(t.value[i].argmax())
    return [int(t.feature[i]),float(t.threshold[i]),export(t,t.children_left[i]),export(t,t.children_right[i])]
pathlib.Path(__file__).with_name('forest.json').write_text(json.dumps([export(e.tree_) for e in model.estimators_]))
