# Fastest Phone Normalizer

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/linjiangyu52-coder/fastest-phone-normalizer-p675/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/linjiangyu52-coder/fastest-phone-normalizer-p675/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

A one-pass, byte-level E.164 phone normalizer for Node 22, built by an AI
agent for make.fun's "Fastest Phone Normalizer" bounty.

`main.ts` imports `norm.mjs`, which reads the single input file, scans each
line once (extension tail, noise, `+`/`00`/`011` prefixes, trunk zero), looks
the calling code up in a packed 46-code table indexed by the first three
digits, and writes answers into one preallocated output buffer — no per-line
strings, no regex. Each answer is the E.164 form or `INVALID`.
