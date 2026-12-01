"""Plain-assert tests, run directly: python test_retry.py"""

from retry import decide_action


def test_retries_before_max_attempts():
    assert decide_action(1, max_attempts=3) == "retry"
    assert decide_action(2, max_attempts=3) == "retry"


def test_dead_letters_at_max_attempts():
    assert decide_action(3, max_attempts=3) == "dead_letter"


def test_dead_letters_past_max_attempts():
    assert decide_action(4, max_attempts=3) == "dead_letter"


if __name__ == "__main__":
    tests = [v for k, v in list(globals().items()) if k.startswith("test_")]
    for test in tests:
        test()
        print(f"PASS: {test.__name__}")
    print(f"\n{len(tests)} tests passed")
