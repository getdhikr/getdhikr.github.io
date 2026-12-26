/* global AudioWorkletProcessor, sampleRate, registerProcessor */
// Send short mono frames to the matcher. The output stays silent.
class Frames extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frame = new Float32Array(Math.round(sampleRate / 50));
    this.index = 0;
  }
  process(inputs) {
    const samples = inputs[0]?.[0];
    if (samples)
      for (const sample of samples) {
        this.frame[this.index++] = sample;
        if (this.index === this.frame.length) {
          this.port.postMessage(this.frame);
          this.index = 0;
        }
      }
    return true;
  }
}
registerProcessor("dhikr-frames", Frames);
