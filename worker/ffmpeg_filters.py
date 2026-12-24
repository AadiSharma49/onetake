"""Pure ffmpeg filter-string building for the render job. Kept
dependency-free (no boto3/psycopg) so it's trivial to unit test.
"""


def build_trim_filter(keep_ranges_ms: list[dict]) -> str:
    """The ffmpeg filter_complex string that trims input [0] down to just
    keep_ranges_ms and concats the pieces back together.
    """
    trims = []
    concat_inputs = []
    for i, keep_range in enumerate(keep_ranges_ms):
        start = keep_range["startMs"] / 1000
        end = keep_range["endMs"] / 1000
        trims.append(
            f"[0:v]trim=start={start}:end={end},setpts=PTS-STARTPTS[v{i}];"
            f"[0:a]atrim=start={start}:end={end},asetpts=PTS-STARTPTS[a{i}]"
        )
        concat_inputs.append(f"[v{i}][a{i}]")

    return (
        ";".join(trims)
        + ";"
        + "".join(concat_inputs)
        + f"concat=n={len(keep_ranges_ms)}:v=1:a=1[outv][outa]"
    )
