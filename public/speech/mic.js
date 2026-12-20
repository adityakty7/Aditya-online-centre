// Batch mono PCM for the local decoder. The output stays silent.
class OrderMicrophone extends AudioWorkletProcessor {
  buffer = new Float32Array(2048);
  offset = 0;
  process(inputs) {
    const samples = inputs[0]?.[0];
    if (samples) {
      for (const sample of samples) {
        this.buffer[this.offset++] = sample;
        if (this.offset === this.buffer.length) {
          this.port.postMessage(this.buffer, [this.buffer.buffer]);
          this.buffer = new Float32Array(2048);
          this.offset = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor('order-microphone', OrderMicrophone);
