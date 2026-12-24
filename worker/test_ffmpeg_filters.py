"""Plain-assert tests, run directly: python test_render_job.py"""

from ffmpeg_filters import build_trim_filter


def test_single_range_trims_and_concats_with_one_segment():
    filter_complex = build_trim_filter([{"startMs": 0, "endMs": 1500}])
    assert "[0:v]trim=start=0.0:end=1.5,setpts=PTS-STARTPTS[v0]" in filter_complex
    assert "[0:a]atrim=start=0.0:end=1.5,asetpts=PTS-STARTPTS[a0]" in filter_complex
    assert filter_complex.endswith("[v0][a0]concat=n=1:v=1:a=1[outv][outa]")


def test_multiple_ranges_produce_one_trim_pair_each():
    filter_complex = build_trim_filter(
        [{"startMs": 0, "endMs": 1000}, {"startMs": 2000, "endMs": 3000}]
    )
    assert "[v0]" in filter_complex and "[v1]" in filter_complex
    assert filter_complex.endswith("[v0][a0][v1][a1]concat=n=2:v=1:a=1[outv][outa]")


if __name__ == "__main__":
    tests = [v for k, v in list(globals().items()) if k.startswith("test_")]
    for test in tests:
        test()
        print(f"PASS: {test.__name__}")
    print(f"\n{len(tests)} tests passed")
