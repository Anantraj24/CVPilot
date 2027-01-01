# Local AI and privacy

The editor's writing copilot works without a model for basic whitespace cleanup. Optional WebLLM uses SmolLM2-360M-Instruct-q0f16-MLC in a dedicated worker. It requires WebGPU with shader-f16. Loading requires explicit consent; approximately 0.7 GB of weights plus runtime files are downloaded from public model hosts. WebLLM lists roughly 872 MB of GPU memory for this model. Hardware support varies.

The model runs locally. Resume text is not sent to a hosted inference API. Suggestions are validated for new tokens, numbers and negation, and still require human review. Stop terminates the worker; the editor can clear the model cache. Real GPU inference has not been verified in this environment.

Model: https://huggingface.co/mlc-ai/SmolLM2-360M-Instruct-q0f16-MLC (base model Apache-2.0).
