"""The grid world and REINFORCE for the reinforcement learning post.

A 5 x 5 grid, rows counted from the top. The agent starts in the bottom-left corner. The goal (top-right) gives +1,
the pit gives -1, and both end the episode. Every other step costs STEP_COST. A move into the edge leaves the agent
where it is. An episode also ends after MAX_STEPS steps. The policy is a table of scores, one row of 4 per cell,
turned into action probabilities by a softmax."""
import numpy as np

N = 5
START = (4, 0)
GOAL = (0, 4)
PIT = (1, 3)
STEP_COST = -0.01
GAMMA = 0.95
MAX_STEPS = 50
MOVES = [(-1, 0), (0, 1), (1, 0), (0, -1)]  # up, right, down, left


def step(s, a):
    r, c = s[0] + MOVES[a][0], s[1] + MOVES[a][1]
    if not (0 <= r < N and 0 <= c < N):
        r, c = s
    if (r, c) == GOAL:
        return (r, c), 1.0, True
    if (r, c) == PIT:
        return (r, c), -1.0, True
    return (r, c), STEP_COST, False


def probs(theta, s):
    z = theta[s[0], s[1]]
    e = np.exp(z - z.max())
    return e / e.sum()


def episode(theta, rng):
    s, states, actions, rewards = START, [], [], []
    for _ in range(MAX_STEPS):
        a = min(3, int(np.searchsorted(np.cumsum(probs(theta, s)), rng.random())))
        s2, r, done = step(s, a)
        states.append(s); actions.append(a); rewards.append(r)
        s = s2
        if done:
            break
    return states, actions, rewards, s


def returns(rewards):
    G, out = 0.0, []
    for r in reversed(rewards):
        G = r + GAMMA * G
        out.append(G)
    return out[::-1]


def train(seed, episodes=500, lr=0.5, baseline=True, beta=0.1, snap=None):
    """REINFORCE. With baseline=True, each cell keeps a running average b of the returns seen from it, and the update
    uses G - b. Returns the start return of every episode, the outcome, and optional snapshots of the policy."""
    rng = np.random.default_rng(seed)
    theta = np.zeros((N, N, 4))
    b = np.zeros((N, N))
    log = dict(ret=[], end=[], steps=[], snaps={}, paths={})
    for ep in range(episodes):
        if snap is not None and ep in snap:
            log["snaps"][ep] = np.array([[probs(theta, (r, c)) for c in range(N)] for r in range(N)])
        states, actions, rewards, last = episode(theta, rng)
        if snap is not None and ep in snap:
            log["paths"][ep] = [list(s) for s in states] + [list(last)]
        G = returns(rewards)
        log["ret"].append(G[0])
        log["end"].append("goal" if last == GOAL else "pit" if last == PIT else "timeout")
        log["steps"].append(len(rewards))
        for s, a, g in zip(states, actions, G):
            p = probs(theta, s)
            adv = g - b[s] if baseline else g
            grad = -p
            grad[a] += 1.0
            theta[s[0], s[1]] += lr * adv * grad
            if baseline:
                b[s] += beta * (g - b[s])
    if snap is not None and episodes in snap:
        log["snaps"][episodes] = np.array([[probs(theta, (r, c)) for c in range(N)] for r in range(N)])
    log["theta"] = theta
    return log
