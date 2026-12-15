// Records sorting runs off the main thread (./runs.ts): the page stays responsive while a big
// array's run is worked out. It sends the run back packed in typed arrays, transferred, not copied.
import { generatorFor } from "./generatorFor";
import { recordRun, transferables } from "./timeline";
import type { Algorithm, SortOptions } from "./types";

type Request = { id: number; algorithm: Algorithm; input: number[]; cap: number; options: SortOptions };

self.onmessage = ({ data }: MessageEvent<Request>) => {
  const run = recordRun(generatorFor(data.algorithm, data.options), data.input, data.cap);
  (self as unknown as Worker).postMessage({ id: data.id, run }, transferables(run));
};
