"""Plain-assert tests, run directly: python test_cleanup.py
No pytest dependency added for one file — not worth it yet.
"""

from cleanup import find_fillers, find_pauses


def test_find_fillers_matches_known_words_only():
    words = [
        {"word": "So", "start": 0.0, "end": 0.2},
        {"word": "um", "start": 0.3, "end": 0.5},
        {"word": "this", "start": 0.6, "end": 0.8},
        {"word": "is", "start": 0.9, "end": 1.0},
        {"word": "like", "start": 1.1, "end": 1.3},
        {"word": "cool", "start": 1.4, "end": 1.6},
    ]
    fillers = find_fillers(words)
    assert [f.word for f in fillers] == ["um", "like"]


def test_find_fillers_strips_punctuation_before_matching():
    words = [{"word": "Um,", "start": 0.0, "end": 0.3}]
    fillers = find_fillers(words)
    assert len(fillers) == 1


def test_find_pauses_flags_gaps_over_threshold():
    words = [
        {"word": "Hello", "start": 0.0, "end": 0.5},
        {"word": "world", "start": 3.0, "end": 3.5},  # 2.5s gap
        {"word": "today", "start": 3.6, "end": 4.0},  # 0.1s gap
    ]
    pauses = find_pauses(words, threshold_seconds=1.5)
    assert len(pauses) == 1
    assert pauses[0].duration == 2.5


def test_find_pauses_empty_for_tightly_spoken_words():
    words = [
        {"word": "Hello", "start": 0.0, "end": 0.5},
        {"word": "world", "start": 0.55, "end": 1.0},
    ]
    assert find_pauses(words) == []


if __name__ == "__main__":
    tests = [v for k, v in list(globals().items()) if k.startswith("test_")]
    for test in tests:
        test()
        print(f"PASS: {test.__name__}")
    print(f"\n{len(tests)} tests passed")
