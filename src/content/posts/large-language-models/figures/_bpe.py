"""Byte-pair encoding run on a tiny corpus in the toy language of the embeddings post, extended with a few plurals
(cats, birds, dogs, chase, eat). Every word starts with the marker "_" for the space in front of it. Each step counts
all pairs of neighbouring tokens and merges the most frequent one; a tie goes to the pair that appears first in the
text. Prints the merges, the corpus length before and after, and how a few words end up tokenized, and writes
_bpe.json. Run: python3 _bpe.py"""
import json
from pathlib import Path

CORPUS = [
    "the cat chases the mouse",
    "the cats chase the birds",
    "the dog eats meat",
    "the cat eats fish",
    "the bird sees the cat",
    "the bird eats seeds",
    "the cat drinks milk",
    "the fish chases the cat",
    "the fish eat cheese",
    "the bird sees the mouse",
    "the cats eat meat",
    "the dogs eat the seeds",
]
STEPS = 14


def split(word):
    return ["_"] + list(word)


def apply(tokens, a, b):
    out, i = [], 0
    while i < len(tokens):
        if i < len(tokens) - 1 and tokens[i] == a and tokens[i + 1] == b:
            out.append(a + b)
            i += 2
        else:
            out.append(tokens[i])
            i += 1
    return out


def encode(word, merges):
    tokens = split(word)
    for a, b, _ in merges:
        tokens = apply(tokens, a, b)
    return tokens


words = [split(w) for s in CORPUS for w in s.split()]
start = sum(len(w) for w in words)
merges = []
for _ in range(STEPS):
    counts, first = {}, {}
    pos = 0
    for w in words:
        for pair in zip(w, w[1:]):
            counts[pair] = counts.get(pair, 0) + 1
            first.setdefault(pair, pos)
            pos += 1
    best = max(counts, key=lambda p: (counts[p], -first[p]))
    merges.append((best[0], best[1], counts[best]))
    words = [apply(w, *best) for w in words]
end = sum(len(w) for w in words)

print(f"{len(CORPUS)} sentences, {sum(s.split().count('the') for s in CORPUS)} times 'the'")
for i, (a, b, k) in enumerate(merges, 1):
    print(f"{i:2d}  {a} + {b} -> {a + b}  ({k} times)")
print(f"corpus length: {start} symbols -> {end} tokens after {STEPS} merges")
examples = {w: encode(w, merges) for w in ["the", "cat", "cats", "birds", "eats", "meat", "likes"]}
for w, t in examples.items():
    print(f"{w:6s} -> {' '.join(t)}")
Path(__file__).with_name("_bpe.json").write_text(json.dumps(dict(
    corpus=CORPUS, merges=[dict(step=i, a=a, b=b, new=a + b, count=k) for i, (a, b, k) in enumerate(merges, 1)],
    start=start, end=end, examples=examples), indent=1))
