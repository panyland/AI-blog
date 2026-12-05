"""The moving-goal experiment in the reinforcement learning post: a table policy against a policy network.

A 5 x 5 grid without a pit. Every episode places the goal (+1, ends the episode) and the start at random cells; every
other step costs -0.01, discount 0.95, at most 30 steps. The state is the agent's position plus the goal's position.
Five goal positions (HELD) are never used in training. The table policy keeps 4 scores per (position, goal) pair, the
network reads the 4 numbers (row, column, goal row, goal column) / 4 through two hidden layers of 32 ReLU neurons and
a softmax. Both are trained with REINFORCE for 4,000 episodes; the network's gradient is backpropagated and Adam takes
the steps. Afterwards both follow their most likely move from every start cell, for the training goals and for the
held-out goals. Writes _moving_goal.json. Run: OMP_NUM_THREADS=1 python3 _moving_goal.py (about 10 s per seed)"""
import json
from pathlib import Path
import numpy as np
N=5; MOVES=[(-1,0),(0,1),(1,0),(0,-1)]; GAMMA=0.95; MAXS=30; COST=-0.01
HELD=[(0,0),(2,2),(4,4),(0,3),(3,1)]
CELLS=[(r,c) for r in range(N) for c in range(N)]
TRAIN_GOALS=[c for c in CELLS if c not in HELD]
def mv(s,a):
    r,c=s[0]+MOVES[a][0],s[1]+MOVES[a][1]
    return (r,c) if 0<=r<N and 0<=c<N else s
def feat(s,g): return np.array([s[0],s[1],g[0],g[1]])/4.0
def run(policy,s,g,rng,greedy=False):
    S,A,R=[],[],[]
    for _ in range(MAXS):
        p=policy(s,g); a=int(np.argmax(p)) if greedy else min(3,int(np.searchsorted(np.cumsum(p),rng.random())))
        s2=mv(s,a); done=s2==g; S.append(s);A.append(a);R.append(1.0 if done else COST); s=s2
        if done: break
    return S,A,R,s==g
def rets(R):
    G=0;o=[]
    for r in reversed(R): G=r+GAMMA*G; o.append(G)
    return o[::-1]
def adam_step(P,acc,M,V,t,lr):
    for i in range(len(P)):
        for j in range(2):
            g=-acc[i][j]; M[i][j]=.9*M[i][j]+.1*g; V[i][j]=.999*V[i][j]+.001*g*g
            P[i][j]-=lr*(M[i][j]/(1-.9**t))/(np.sqrt(V[i][j]/(1-.999**t))+1e-8)
def train_net(seed,eps):
    rng=np.random.default_rng(seed); P=init(rng,(4,32,32,4))
    M=[[np.zeros_like(w) for w in l] for l in P]; V=[[np.zeros_like(w) for w in l] for l in P]; base=0
    pol=lambda s,g: forward(P,feat(s,g))[0]
    for t in range(1,eps+1):
        g=TRAIN_GOALS[rng.integers(len(TRAIN_GOALS))]; s=CELLS[rng.integers(25)]
        while s==g: s=CELLS[rng.integers(25)]
        S,A,R,_=run(pol,s,g,rng); G=rets(R)
        acc=[[np.zeros_like(w) for w in l] for l in P]
        for st,a,gg in zip(S,A,G):
            p,hs=forward(P,feat(st,g)); d=-p; d[a]+=1; 
            for i in range(len(P)-1,-1,-1):
                acc[i][0]+=(gg-base)*np.outer(d,hs[i]); acc[i][1]+=(gg-base)*d
                if i: d=(P[i][0].T@d)*(hs[i]>0)
        base+=0.05*(np.mean(G)-base)
        adam_step(P,acc,M,V,t,0.003)
    return pol
def train_table(seed,eps,lr=0.5):
    rng=np.random.default_rng(seed); th={}; b={}
    def pol(s,g):
        z=th.get((s,g),np.zeros(4)); e=np.exp(z-z.max()); return e/e.sum()
    for t in range(eps):
        g=TRAIN_GOALS[rng.integers(len(TRAIN_GOALS))]; s=CELLS[rng.integers(25)]
        while s==g: s=CELLS[rng.integers(25)]
        S,A,R,_=run(pol,s,g,rng); G=rets(R)
        for st,a,gg in zip(S,A,G):
            k=(st,g); p=pol(st,g); gr=-p; gr[a]+=1; th[k]=th.get(k,np.zeros(4))+lr*(gg-b.get(k,0))*gr; b[k]=b.get(k,0)+0.1*(gg-b.get(k,0))
    return pol
def evaluate(pol,goals):
    ok=[];steps=[]
    for g in goals:
        for s in CELLS:
            if s==g: continue
            S,_,_,succ=run(pol,s,g,None,greedy=True); ok.append(succ)
            if succ: steps.append(len(S)-(abs(s[0]-g[0])+abs(s[1]-g[1])))
    return np.mean(ok), np.mean(steps) if steps else None


def init(rng, sizes):
    return [[rng.normal(0, np.sqrt(2 / a), (b, a)), np.zeros(b)] for a, b in zip(sizes[:-1], sizes[1:])]


def forward(P, x):
    hs = [x]
    for i, (W, b) in enumerate(P):
        z = W @ hs[-1] + b
        hs.append(np.maximum(0, z) if i < len(P) - 1 else z)
    z = hs[-1] - hs[-1].max()
    return np.exp(z) / np.exp(z).sum(), hs


if __name__ == "__main__":
    out = {"held": HELD, "runs": []}
    for seed in range(3):
        pn, pt = train_net(seed, 4000), train_table(seed, 4000)
        r = dict(net_train=evaluate(pn, TRAIN_GOALS), net_held=evaluate(pn, HELD),
                 table_train=evaluate(pt, TRAIN_GOALS), table_held=evaluate(pt, HELD))
        print(seed, {k: (round(float(v[0]), 4), None if v[1] is None else round(float(v[1]), 3)) for k, v in r.items()})
        out["runs"].append({k: [float(v[0]), None if v[1] is None else float(v[1])] for k, v in r.items()})
        if seed == 0:  # most likely move per cell for the held-out goal in the centre, for the figure
            g = (2, 2)
            out["fig"] = dict(goal=g, net=[[int(np.argmax(pn((r_, c), g))) for c in range(N)] for r_ in range(N)],
                              table=[[float(pt((r_, c), g).max() - pt((r_, c), g).min()) for c in range(N)] for r_ in range(N)])
    Path(__file__).with_name("_moving_goal.json").write_text(json.dumps(out))
